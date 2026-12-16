import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { BedtimeStory, LearningProgress } from '../types/literacy';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  deserializeProgressFromFirestore,
  deserializeStoryFromFirestore,
  isValidFirestoreDocId,
  sanitizeProgressForFirestore,
  sanitizeStoryForFirestore,
} from '../utils/cloudSyncEngine';

/**
 * Ensures the parent `/users/{uid}` document exists (required by the Firestore Master Gate
 * before reading or writing `/progress` and `/stories` subcollections).
 */
export async function ensureUserProfileDocument(user: User): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const safeDisplayName = (user.displayName || '字趣家长')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.MAX_DISPLAY_NAME_LEN);
  const safeEmail = user.email
    ? user.email.trim().slice(0, BLUEPRINT_LIMITS.MAX_EMAIL_LEN)
    : undefined;

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!snap.exists()) {
    try {
      const payload: Record<string, unknown> = {
        uid,
        displayName: safeDisplayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safeEmail) {
        payload.email = safeEmail;
      }
      await setDoc(ref, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return;
  }

  const existingData = snap.data();
  const needsUpdate =
    existingData.displayName !== safeDisplayName ||
    (safeEmail && existingData.email !== safeEmail);

  if (needsUpdate) {
    try {
      const patch: Record<string, unknown> = {
        displayName: safeDisplayName,
        updatedAt: serverTimestamp(),
      };
      if (safeEmail) {
        patch.email = safeEmail;
      }
      await updateDoc(ref, patch);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }
}

export async function fetchCloudProgressOnce(uid: string): Promise<LearningProgress | null> {
  const progressPath = `users/${uid}/progress/main`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'progress', 'main'));
    if (!snap.exists()) return null;
    return deserializeProgressFromFirestore(snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, progressPath);
  }
}

export function subscribeCloudProgress(
  uid: string,
  onProgress: (cloudProgress: LearningProgress | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const progressPath = `users/${uid}/progress/main`;
  const ref = doc(db, 'users', uid, 'progress', 'main');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return;
      if (!snapshot.exists()) {
        onProgress(null);
        return;
      }
      onProgress(deserializeProgressFromFirestore(snapshot.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, progressPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveCloudProgress(
  uid: string,
  progress: LearningProgress,
  knownExistsInCloud: boolean
): Promise<void> {
  const progressPath = `users/${uid}/progress/main`;
  const ref = doc(db, 'users', uid, 'progress', 'main');
  const sanitized = sanitizeProgressForFirestore(progress, uid);

  let exists = knownExistsInCloud;
  if (!exists) {
    try {
      const snap = await getDoc(ref);
      exists = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, progressPath);
    }
  }

  if (!exists) {
    try {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, progressPath);
    }
    return;
  }

  // Update only mutable progress fields (keep immutable ownerId & createdAt intact)
  const { ownerId: _ignoredOwner, ...mutableFields } = sanitized;
  try {
    await updateDoc(ref, {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, progressPath);
  }
}

export async function fetchCloudStoriesOnce(uid: string): Promise<BedtimeStory[]> {
  const storiesPath = `users/${uid}/stories`;
  try {
    const q = query(
      collection(db, 'users', uid, 'stories'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const stories: BedtimeStory[] = [];
    for (const d of snap.docs) {
      const parsed = deserializeStoryFromFirestore(d.data() as Record<string, unknown>);
      if (parsed) stories.push(parsed);
    }
    return stories;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, storiesPath);
  }
}

export async function saveCloudStory(uid: string, story: BedtimeStory): Promise<void> {
  const sanitized = sanitizeStoryForFirestore(story, uid);
  const storyId = sanitized.id;
  if (!isValidFirestoreDocId(storyId)) return;

  const storyPath = `users/${uid}/stories/${storyId}`;
  const ref = doc(db, 'users', uid, 'stories', storyId);

  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, storyPath);
  }

  if (!exists) {
    try {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, storyPath);
    }
    return;
  }

  const { ownerId: _o, id: _i, source: _s, ...mutableFields } = sanitized;
  try {
    await updateDoc(ref, {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, storyPath);
  }
}

export async function deleteCloudStory(uid: string, storyId: string): Promise<void> {
  if (!isValidFirestoreDocId(storyId)) return;
  const storyPath = `users/${uid}/stories/${storyId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'stories', storyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, storyPath);
  }
}
