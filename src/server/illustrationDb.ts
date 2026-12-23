import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  buildIllustrationFileUrl,
  cacheKeyToSafeFilename,
  isSafeStoredFilename,
  mimeTypeFromStoredFilename,
  sanitizeIllustrationCacheKey,
} from '../utils/illustrationCacheEngine.ts';

export interface StoredIllustrationRecord {
  cacheKey: string;
  filename: string;
  mimeType: string;
  data: Buffer;
  sizeBytes: number;
  prompt: string;
  model: string;
  updatedAt: number;
}

export interface RadicalIllustrationSlotStatus {
  radicalId: number;
  slot: 'origin' | 'scene';
  cacheKey: string;
}

export interface RadicalIllustrationCoverage {
  totalSlots: number;
  generatedCount: number;
  missingCount: number;
  missingSlots: RadicalIllustrationSlotStatus[];
}

export class IllustrationDatabase {
  private readonly db: DatabaseSync;
  private readonly legacyDir: string | null;

  constructor(dbPath: string, legacyDir?: string) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.legacyDir = legacyDir ?? null;
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA synchronous = NORMAL;');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS illustrations (
        cache_key TEXT PRIMARY KEY,
        filename TEXT NOT NULL UNIQUE,
        mime_type TEXT NOT NULL,
        data BLOB NOT NULL,
        size_bytes INTEGER NOT NULL,
        prompt TEXT NOT NULL DEFAULT '',
        model TEXT NOT NULL DEFAULT '',
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_illustrations_filename
        ON illustrations(filename);
    `);

    if (this.legacyDir) {
      this.migrateLegacyDiskCache(this.legacyDir);
    }
  }

  /**
   * Imports any legacy disk files referenced in manifest.json into SQLite once
   * so existing generated illustrations are preserved seamlessly.
   */
  migrateLegacyDiskCache(cacheDir: string): number {
    const manifestPath = path.join(cacheDir, 'manifest.json');
    if (!fs.existsSync(manifestPath)) return 0;

    let parsed: unknown;
    try {
      parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    } catch {
      return 0;
    }
    if (!parsed || typeof parsed !== 'object') return 0;

    const existsStmt = this.db.prepare(
      'SELECT 1 FROM illustrations WHERE cache_key = ? LIMIT 1'
    );
    const insertStmt = this.db.prepare(`
      INSERT OR IGNORE INTO illustrations (
        cache_key, filename, mime_type, data, size_bytes, prompt, model, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let imported = 0;
    for (const [rawKey, rawMeta] of Object.entries(parsed as Record<string, unknown>)) {
      const validKey = sanitizeIllustrationCacheKey(rawKey);
      if (!validKey || !rawMeta || typeof rawMeta !== 'object') continue;
      const meta = rawMeta as { filename?: unknown; mimeType?: unknown; updatedAt?: unknown };
      if (!isSafeStoredFilename(meta.filename)) continue;

      const already = existsStmt.get(validKey);
      if (already) continue;

      const filePath = path.join(cacheDir, meta.filename);
      if (!fs.existsSync(filePath)) continue;

      try {
        const buf = fs.readFileSync(filePath);
        if (buf.length < 32) continue;
        const mimeType =
          typeof meta.mimeType === 'string' && meta.mimeType
            ? meta.mimeType
            : mimeTypeFromStoredFilename(meta.filename);
        const updatedAt = typeof meta.updatedAt === 'number' ? meta.updatedAt : Date.now();
        insertStmt.run(
          validKey,
          meta.filename,
          mimeType,
          buf,
          buf.length,
          '',
          'legacy-migrated',
          updatedAt
        );
        imported += 1;
      } catch {
        // Skip unreadable legacy file
      }
    }
    return imported;
  }

  upsertIllustration(params: {
    cacheKey: string;
    data: Buffer;
    mimeType: string;
    prompt?: string;
    model?: string;
  }): { filename: string; updatedAt: number; url: string } {
    const validKey = sanitizeIllustrationCacheKey(params.cacheKey);
    if (!validKey) {
      throw new Error(`Invalid illustration cacheKey: ${params.cacheKey}`);
    }
    const mimeType = params.mimeType || 'image/jpeg';
    const filename = cacheKeyToSafeFilename(validKey, mimeType);
    const updatedAt = Date.now();

    // Remove stale row if the filename changed extension
    const prevStmt = this.db.prepare('SELECT filename FROM illustrations WHERE cache_key = ?');
    const prev = prevStmt.get(validKey) as { filename?: string } | undefined;
    if (prev?.filename && prev.filename !== filename) {
      this.db.prepare('DELETE FROM illustrations WHERE cache_key = ?').run(validKey);
    }

    const stmt = this.db.prepare(`
      INSERT INTO illustrations (
        cache_key, filename, mime_type, data, size_bytes, prompt, model, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(cache_key) DO UPDATE SET
        filename = excluded.filename,
        mime_type = excluded.mime_type,
        data = excluded.data,
        size_bytes = excluded.size_bytes,
        prompt = excluded.prompt,
        model = excluded.model,
        updated_at = excluded.updated_at
    `);
    stmt.run(
      validKey,
      filename,
      mimeType,
      params.data,
      params.data.length,
      params.prompt ?? '',
      params.model ?? '',
      updatedAt
    );

    return {
      filename,
      updatedAt,
      url: buildIllustrationFileUrl(filename, updatedAt),
    };
  }

  getIllustrationUrl(cacheKey: string): string | null {
    const validKey = sanitizeIllustrationCacheKey(cacheKey);
    if (!validKey) return null;
    const row = this.db
      .prepare('SELECT filename, updated_at FROM illustrations WHERE cache_key = ? LIMIT 1')
      .get(validKey) as { filename?: string; updated_at?: number } | undefined;
    if (!row?.filename || !isSafeStoredFilename(row.filename)) return null;
    return buildIllustrationFileUrl(row.filename, Number(row.updated_at ?? Date.now()));
  }

  getIllustrationByFilename(
    filename: string
  ): { data: Buffer; mimeType: string; updatedAt: number } | null {
    if (!isSafeStoredFilename(filename)) return null;
    const row = this.db
      .prepare('SELECT data, mime_type, updated_at FROM illustrations WHERE filename = ? LIMIT 1')
      .get(filename) as
      | { data?: Uint8Array; mime_type?: string; updated_at?: number }
      | undefined;

    if (row?.data) {
      return {
        data: Buffer.from(row.data),
        mimeType: row.mime_type || mimeTypeFromStoredFilename(filename),
        updatedAt: Number(row.updated_at ?? Date.now()),
      };
    }

    // Legacy disk fallback if a file exists outside SQLite
    if (this.legacyDir) {
      const legacyPath = path.join(this.legacyDir, filename);
      if (fs.existsSync(legacyPath)) {
        try {
          return {
            data: fs.readFileSync(legacyPath),
            mimeType: mimeTypeFromStoredFilename(filename),
            updatedAt: Math.round(fs.statSync(legacyPath).mtimeMs),
          };
        } catch {
          return null;
        }
      }
    }
    return null;
  }

  getAllIllustrationUrls(): Record<string, string> {
    const rows = this.db
      .prepare('SELECT cache_key, filename, updated_at FROM illustrations')
      .all() as Array<{ cache_key: string; filename: string; updated_at: number }>;

    const items: Record<string, string> = {};
    for (const row of rows) {
      if (!isSafeStoredFilename(row.filename)) continue;
      items[row.cache_key] = buildIllustrationFileUrl(row.filename, Number(row.updated_at));
    }
    return items;
  }

  deleteIllustration(cacheKey: string): boolean {
    const validKey = sanitizeIllustrationCacheKey(cacheKey);
    if (!validKey) return false;
    const result = this.db
      .prepare('DELETE FROM illustrations WHERE cache_key = ?')
      .run(validKey);
    return Number(result.changes) > 0;
  }

  getRadicalIllustrationCoverage(radicalIds: number[]): RadicalIllustrationCoverage {
    const existingRows = this.db
      .prepare("SELECT cache_key FROM illustrations WHERE cache_key LIKE 'radical-%'")
      .all() as Array<{ cache_key: string }>;
    const existingKeys = new Set(existingRows.map((r) => r.cache_key));

    const missingSlots: RadicalIllustrationSlotStatus[] = [];
    for (const radicalId of radicalIds) {
      for (const slot of ['origin', 'scene'] as const) {
        const cacheKey = `radical-${radicalId}-${slot}`;
        if (!existingKeys.has(cacheKey)) {
          missingSlots.push({ radicalId, slot, cacheKey });
        }
      }
    }

    const totalSlots = radicalIds.length * 2;
    const generatedCount = totalSlots - missingSlots.length;
    return {
      totalSlots,
      generatedCount,
      missingCount: missingSlots.length,
      missingSlots,
    };
  }

  getTotalCount(): number {
    const row = this.db.prepare('SELECT COUNT(*) AS cnt FROM illustrations').get() as {
      cnt?: number;
    };
    return Number(row?.cnt ?? 0);
  }

  close(): void {
    this.db.close();
  }
}
