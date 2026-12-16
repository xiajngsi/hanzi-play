import type { CharacterItem, DailyTheme, RadicalItem } from '../types/literacy';
import { RADICALS_80, RADICAL_BY_SYMBOL } from './radicals80';
import { DAILY_CHARS_PART_1 } from './dailyCharsPart1';
import { DAILY_CHARS_PART_2 } from './dailyCharsPart2';
import { DAILY_800_GROUPS } from './dailyChars800Order';
import { DAILY_CHARS_800_EXTRA_A, type ExtraCharMeta } from './dailyChars800ExtraA';
import { DAILY_CHARS_800_EXTRA_B } from './dailyChars800ExtraB';

const FALLBACK_RADICAL_SYMBOL: Record<string, string> = {
  立: '木',
  甘: '口',
};

function resolveRadical(symbol: string): RadicalItem {
  const direct = RADICAL_BY_SYMBOL.get(symbol);
  if (direct) return direct;
  const mapped = FALLBACK_RADICAL_SYMBOL[symbol];
  if (mapped && RADICAL_BY_SYMBOL.has(mapped)) {
    return RADICAL_BY_SYMBOL.get(mapped)!;
  }
  return RADICALS_80[0];
}

// Reuse all rich handcrafted metadata from the original 300-character corpus
const LEGACY_BY_CHAR = new Map<
  string,
  { pinyin: string; radicalSymbol: string; formula: string; mnemonic: string; word: string }
>();
for (const [char, pinyin, radicalSymbol, formula, mnemonic, word] of [
  ...DAILY_CHARS_PART_1,
  ...DAILY_CHARS_PART_2,
]) {
  if (!LEGACY_BY_CHAR.has(char)) {
    LEGACY_BY_CHAR.set(char, { pinyin, radicalSymbol, formula, mnemonic, word });
  }
}

const EXTRA_BY_CHAR: Record<string, ExtraCharMeta> = {
  ...DAILY_CHARS_800_EXTRA_A,
  ...DAILY_CHARS_800_EXTRA_B,
};

export const DAILY_800_CHARACTERS: CharacterItem[] = [];

let runningRank = 0;
for (const group of DAILY_800_GROUPS) {
  for (const ch of Array.from(group.chars)) {
    runningRank += 1;
    const legacy = LEGACY_BY_CHAR.get(ch);
    const extra = EXTRA_BY_CHAR[ch];

    let pinyin = '';
    let radicalSymbol = '十';
    let formula = `汉字：${ch}`;
    let mnemonic = `认真记住“${ch}”字，在绘本里经常能遇见它！`;
    let word = ch;

    if (legacy) {
      pinyin = legacy.pinyin;
      radicalSymbol = legacy.radicalSymbol;
      formula = legacy.formula;
      mnemonic = legacy.mnemonic;
      word = legacy.word;
    } else if (extra) {
      [pinyin, radicalSymbol, word, formula, mnemonic] = extra;
    }

    const rad = resolveRadical(radicalSymbol);
    DAILY_800_CHARACTERS.push({
      id: `d800-${runningRank}-${ch}`,
      rank: runningRank,
      groupIndex: group.index,
      char: ch,
      pinyin,
      radicalId: rad.id,
      radicalSymbol: rad.symbol,
      formula,
      mnemonic,
      word,
      theme: group.theme,
      isDaily300: true,
    });
  }
}

/**
 * Backward-compatible alias pointing to the full 800-character curriculum.
 */
export const DAILY_300_CHARACTERS: CharacterItem[] = DAILY_800_CHARACTERS;

export const DAILY_CHAR_BY_CHAR = new Map<string, CharacterItem>(
  DAILY_800_CHARACTERS.map((c) => [c.char, c])
);

const CATEGORY_TO_THEME: Record<RadicalItem['category'], DailyTheme> = {
  自然山水: '自然感官',
  人体动作: '高频动词',
  动物植物: '动物植物',
  生活器物: '衣食住行',
  方位门户: '数字虚词',
  心理语言: '人物情绪',
};

/**
 * Returns complete Fig-2 character rows for any of the 80 radicals:
 * prioritizes the radical's 4 signature examples (reusing rich DAILY_800 records when available),
 * followed by additional DAILY_800 characters belonging to this radical.
 */
export function getCharactersForRadical(radicalId: number): CharacterItem[] {
  const radical = RADICALS_80.find((r) => r.id === radicalId);
  if (!radical) return [];

  const seen = new Set<string>();
  const rows: CharacterItem[] = [];

  // 1. Ensure all 4 signature examples from Fig 1 appear first in Fig 2
  radical.examples.forEach((ex, idx) => {
    if (seen.has(ex.char)) return;
    seen.add(ex.char);
    const existing = DAILY_CHAR_BY_CHAR.get(ex.char);
    if (existing) {
      rows.push({
        ...existing,
        radicalId: radical.id,
        radicalSymbol: radical.symbol,
      });
    } else {
      rows.push({
        id: `rad-${radical.id}-ex-${idx + 1}-${ex.char}`,
        rank: 800 + radical.id * 10 + idx,
        char: ex.char,
        pinyin: ex.pinyin,
        radicalId: radical.id,
        radicalSymbol: radical.symbol,
        formula:
          ex.char === radical.symbol
            ? `独体象形：${ex.char}`
            : `${radical.symbol}（${radical.name}）→ ${ex.char}`,
        mnemonic: `带有“${radical.symbol}”${radical.name}（${radical.meaningTag}），常用在“${ex.word}”里！`,
        word: ex.word,
        theme: CATEGORY_TO_THEME[radical.category],
        isDaily300: false,
      });
    }
  });

  // 2. Append other DAILY_800 characters linked to this radical (capped to 12 for crisp Fig-2 display)
  for (const item of DAILY_800_CHARACTERS) {
    if (rows.length >= 12) break;
    if (item.radicalId === radical.id && !seen.has(item.char)) {
      seen.add(item.char);
      rows.push(item);
    }
  }

  return rows;
}

export const DAILY_THEMES: DailyTheme[] = DAILY_800_GROUPS.map((g) => g.theme);

export { DAILY_800_GROUPS };
