import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { RADICALS_80 } from '../src/data/radicals80.ts';
import { IllustrationDatabase } from '../src/server/illustrationDb.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CACHE_DIR = path.resolve(__dirname, '../data/illustrations');
const DB_PATH = path.join(CACHE_DIR, 'illustrations.db');
const MODEL_ID = 'gemini-3.1-flash-lite-image';
const CONCURRENCY = Math.max(1, Math.min(4, Number(process.env.GEN_CONCURRENCY) || 2));

function buildRadicalPrompt(radical: (typeof RADICALS_80)[number], slot: 'origin' | 'scene'): string {
  if (slot === 'origin') {
    return `Flat warm Chinese children's picture-book vector illustration on a pure clean white background explaining the pictographic origin of Chinese radical "${radical.symbol}" (${radical.name}, ${radical.meaningTag}). Visual story hint: ${radical.story}. Cute rounded minimalist shapes, soft pastel gouache colors, friendly smiling character or nature motif, high print clarity, centered composition, STRICTLY NO text, NO Chinese characters, NO English letters, NO watermarks.`;
  }
  return `Warm Chinese preschool picture-book illustration showing a cheerful daily life scene connected to Chinese radical "${radical.symbol}" (${radical.name}, ${radical.meaningTag}). Story context: ${radical.story}. Bright sky or cozy indoor scene, cute child-friendly flat vector art style with gentle shading, clear contours suitable for A4 color printing, STRICTLY NO text, NO Chinese characters, NO letters, NO watermarks.`;
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    console.error('Missing GEMINI_API_KEY. Please configure a billing-enabled Gemini API key.');
    process.exit(1);
  }

  const db = new IllustrationDatabase(DB_PATH, CACHE_DIR);
  const coverage = db.getRadicalIllustrationCoverage(RADICALS_80.map((r) => r.id));
  console.log(
    `[radical-illustrations] DB coverage: ${coverage.generatedCount}/${coverage.totalSlots} (${coverage.missingCount} missing)`
  );

  if (coverage.missingCount === 0) {
    console.log('[radical-illustrations] All 160 radical illustrations are already in the database!');
    db.close();
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 90_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });

  const radicalById = new Map(RADICALS_80.map((r) => [r.id, r]));
  let completed = 0;
  let failed = 0;
  let quotaStopped = false;
  let cursor = 0;

  const worker = async (workerId: number) => {
    while (cursor < coverage.missingSlots.length && !quotaStopped) {
      const idx = cursor++;
      const job = coverage.missingSlots[idx];
      const radical = radicalById.get(job.radicalId);
      if (!radical) continue;

      const prompt = buildRadicalPrompt(radical, job.slot);
      try {
        const interaction = await ai.interactions.create({
          model: MODEL_ID,
          input: prompt,
          response_format: {
            type: 'image',
            aspect_ratio: '3:4',
          },
          store: false,
        });
        const img = interaction.output_image;
        if (!img?.data) {
          throw new Error('Empty output_image returned');
        }
        const buf = Buffer.from(img.data, 'base64');
        db.upsertIllustration({
          cacheKey: job.cacheKey,
          data: buf,
          mimeType: img.mime_type || 'image/png',
          prompt,
          model: MODEL_ID,
        });
        completed += 1;
        console.log(
          `[worker ${workerId}] OK (${completed}/${coverage.missingCount}) ${job.cacheKey} (${radical.symbol} ${radical.name}) - ${Math.round(buf.length / 1024)}KB`
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        failed += 1;
        console.error(`[worker ${workerId}] FAIL ${job.cacheKey}: ${msg}`);
        if (
          msg.includes('spending cap') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('429') ||
          msg.includes('PERMISSION_DENIED') ||
          msg.includes('API_KEY_INVALID')
        ) {
          quotaStopped = true;
          break;
        }
      }
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i + 1)));

  const finalCoverage = db.getRadicalIllustrationCoverage(RADICALS_80.map((r) => r.id));
  console.log(
    `[radical-illustrations] Finished. Added=${completed}, Failed=${failed}, Total=${finalCoverage.generatedCount}/${finalCoverage.totalSlots}`
  );
  db.close();
  if (quotaStopped || finalCoverage.missingCount > 0) {
    process.exit(1);
  }
}

void main();
