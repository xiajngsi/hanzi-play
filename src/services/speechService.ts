let cachedVoice: SpeechSynthesisVoice | null = null;

function pickChineseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferred =
    voices.find((v) => /zh[-_]CN/i.test(v.lang) && /Tingting|Xiaoxiao|Xiaoyi|Google|Microsoft/i.test(v.name)) ||
    voices.find((v) => /zh[-_]CN/i.test(v.lang)) ||
    voices.find((v) => /^zh/i.test(v.lang));

  cachedVoice = preferred ?? null;
  return cachedVoice;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakChinese(
  text: string,
  rate = 0.82,
  onEnd?: () => void
): boolean {
  if (!isSpeechSupported() || !text.trim()) {
    onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = rate;
    utterance.pitch = 1.05;

    const voice = cachedVoice ?? pickChineseVoice();
    if (voice) {
      utterance.voice = voice;
    }

    if (onEnd) {
      utterance.onend = () => onEnd();
      utterance.onerror = () => onEnd();
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

export function speakLinesSequentially(
  lines: string[],
  rate = 0.78,
  onLineStart?: (index: number) => void,
  onComplete?: () => void
): () => void {
  let cancelled = false;
  if (!isSpeechSupported() || lines.length === 0) {
    onComplete?.();
    return () => {};
  }

  window.speechSynthesis.cancel();

  const playNext = (idx: number) => {
    if (cancelled || idx >= lines.length) {
      if (!cancelled) onComplete?.();
      return;
    }
    onLineStart?.(idx);
    const utterance = new SpeechSynthesisUtterance(lines[idx]);
    utterance.lang = 'zh-CN';
    utterance.rate = rate;
    utterance.pitch = 1.05;
    const voice = cachedVoice ?? pickChineseVoice();
    if (voice) utterance.voice = voice;

    utterance.onend = () => {
      if (!cancelled) {
        setTimeout(() => playNext(idx + 1), 260);
      }
    };
    utterance.onerror = () => {
      if (!cancelled) onComplete?.();
    };
    window.speechSynthesis.speak(utterance);
  };

  playNext(0);

  return () => {
    cancelled = true;
    stopSpeaking();
  };
}
