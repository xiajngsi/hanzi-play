import type {
  WordBuilderCombination,
  WordBuilderFamily,
} from '../types/literacy';

export interface WordBuilderTrayTile {
  radicalSymbol: string;
  radicalMeaning: string;
  isDistractor: boolean;
  radicalId?: number;
}

export type CombineAttemptResult =
  | {
      matched: true;
      combination: WordBuilderCombination;
    }
  | {
      matched: false;
      radicalSymbol: string;
      hint: string;
    };

export interface WordFamilyFilterOptions {
  search: string;
  onlyWithUnknownChars: boolean;
  recognizedChars: Set<string>;
}

export interface WordFamilyStats {
  total: number;
  builtCount: number;
  unknownCount: number;
  knownCount: number;
}

/**
 * Deterministically interleaves valid radicals and distractor tiles so distractors
 * aren't predictably stuck at the very end of the tray.
 */
export function getTrayTilesForFamily(family: WordBuilderFamily): WordBuilderTrayTile[] {
  const valid: WordBuilderTrayTile[] = family.combinations.map((c) => ({
    radicalSymbol: c.radicalSymbol,
    radicalMeaning: c.radicalMeaning,
    isDistractor: false,
    radicalId: c.radicalId,
  }));

  const distractors: WordBuilderTrayTile[] = family.distractors.map((d) => ({
    radicalSymbol: d.radicalSymbol,
    radicalMeaning: d.radicalMeaning,
    isDistractor: true,
  }));

  if (distractors.length === 0) return valid;

  const merged = [...valid];
  // Insert each distractor deterministically around position 2, 4, ... based on family id hash
  const seed = family.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  distractors.forEach((d, idx) => {
    const pos = Math.min(merged.length, ((seed + idx * 2) % Math.max(1, merged.length - 1)) + 1);
    merged.splice(pos, 0, d);
  });
  return merged;
}

/**
 * Evaluates combining a radical tile with the active stem family.
 */
export function attemptCombine(
  family: WordBuilderFamily,
  radicalSymbol: string
): CombineAttemptResult {
  const matchedCombo = family.combinations.find(
    (c) => c.radicalSymbol === radicalSymbol
  );
  if (matchedCombo) {
    return { matched: true, combination: matchedCombo };
  }

  const matchedDistractor = family.distractors.find(
    (d) => d.radicalSymbol === radicalSymbol
  );
  return {
    matched: false,
    radicalSymbol,
    hint:
      matchedDistractor?.hint ??
      `「${radicalSymbol}」和「${family.stem}」手拉手还没组成常用字哦，换个偏旁试试看！`,
  };
}

export function getFamilyStats(
  family: WordBuilderFamily,
  builtWordChars: Set<string>,
  recognizedChars: Set<string>
): WordFamilyStats {
  const total = family.combinations.length;
  let builtCount = 0;
  let knownCount = 0;
  for (const combo of family.combinations) {
    if (builtWordChars.has(combo.resultChar)) builtCount += 1;
    if (recognizedChars.has(combo.resultChar)) knownCount += 1;
  }
  return {
    total,
    builtCount,
    knownCount,
    unknownCount: total - knownCount,
  };
}

export function filterWordFamilies(
  families: WordBuilderFamily[],
  opts: WordFamilyFilterOptions
): WordBuilderFamily[] {
  const q = opts.search.trim().toLowerCase();
  return families.filter((family) => {
    if (opts.onlyWithUnknownChars) {
      const hasUnknown = family.combinations.some(
        (c) => !opts.recognizedChars.has(c.resultChar)
      );
      if (!hasUnknown) return false;
    }

    if (q) {
      const hay = [
        family.stem,
        family.stemPinyin,
        family.title,
        family.familyRhyme,
        ...family.combinations.map(
          (c) => `${c.radicalSymbol}${c.resultChar}${c.pinyin}${c.word}`
        ),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

/**
 * Picks the next target word for "听义选偏旁挑战" mode, prioritizing characters
 * the child does not recognize yet, and avoiding repeating the immediately previous target.
 */
export function pickNextChallengeTarget(
  family: WordBuilderFamily,
  recognizedChars: Set<string>,
  excludeChar?: string
): WordBuilderCombination | null {
  if (family.combinations.length === 0) return null;

  const unknownPool = family.combinations.filter(
    (c) => !recognizedChars.has(c.resultChar) && c.resultChar !== excludeChar
  );
  if (unknownPool.length > 0) {
    return unknownPool[0];
  }

  const remainingPool = family.combinations.filter(
    (c) => c.resultChar !== excludeChar
  );
  if (remainingPool.length > 0) {
    return remainingPool[0];
  }

  return family.combinations[0];
}

export function recordBuiltWordChar(list: string[], char: string): string[] {
  if (char.length !== 1 || list.includes(char)) return list;
  return [...list, char];
}

export interface PrintableCutoutCard {
  id: string;
  kind: 'stem' | 'radical';
  familyId: string;
  familyTitle: string;
  symbol: string;
  subLabel: string;
  hintLine: string;
  answerLine?: string;
  isDistractor?: boolean;
}

export interface PrintableWorksheetClue {
  resultChar: string;
  pinyin: string;
  maskedWord: string;
  fullWord: string;
  radicalSymbol: string;
}

export interface PrintableWorksheetBlock {
  family: WordBuilderFamily;
  radicals: WordBuilderCombination[];
  shuffledClues: PrintableWorksheetClue[];
}

export function selectWordBuilderPrintFamilies(
  families: WordBuilderFamily[],
  range: 'single-family' | 'unknown-families' | 'all-families',
  singleFamilyId: string | undefined,
  recognizedChars: Set<string>
): WordBuilderFamily[] {
  if (range === 'single-family') {
    const found = families.find((f) => f.id === singleFamilyId) ?? families[0];
    return found ? [found] : [];
  }
  if (range === 'unknown-families') {
    return families.filter((fam) =>
      fam.combinations.some((c) => !recognizedChars.has(c.resultChar))
    );
  }
  return families;
}

/**
 * Generates A4 cut-out tabletop game cards: 1 bold stem card + all radical tiles
 * (plus optional distractor "trap" cards) for each selected family.
 */
export function buildPrintableCutoutCards(
  families: WordBuilderFamily[],
  options: {
    recognizedChars: Set<string>;
    skipRecognized: boolean;
    includeDistractors?: boolean;
  }
): PrintableCutoutCard[] {
  const cards: PrintableCutoutCard[] = [];

  for (const fam of families) {
    const activeCombos = options.skipRecognized
      ? fam.combinations.filter((c) => !options.recognizedChars.has(c.resultChar))
      : fam.combinations;

    if (activeCombos.length === 0) continue;

    cards.push({
      id: `${fam.id}-stem`,
      kind: 'stem',
      familyId: fam.id,
      familyTitle: fam.title,
      symbol: fam.stem,
      subLabel: `母字 (${fam.stemPinyin})`,
      hintLine: fam.stemMeaning.split('（')[0],
      answerLine: `可拼：${activeCombos.map((c) => c.resultChar).join(' · ')}`,
    });

    for (const combo of activeCombos) {
      cards.push({
        id: `${fam.id}-rad-${combo.radicalSymbol}`,
        kind: 'radical',
        familyId: fam.id,
        familyTitle: fam.title,
        symbol: combo.radicalSymbol,
        subLabel: combo.radicalMeaning,
        hintLine: `搭配母字「${fam.stem}」`,
        answerLine: `${combo.resultChar} (${combo.pinyin}) · ${combo.word}`,
      });
    }

    if (options.includeDistractors) {
      for (const dist of fam.distractors) {
        cards.push({
          id: `${fam.id}-dist-${dist.radicalSymbol}`,
          kind: 'radical',
          familyId: fam.id,
          familyTitle: fam.title,
          symbol: dist.radicalSymbol,
          subLabel: dist.radicalMeaning,
          hintLine: `干扰卡 · 考考眼力`,
          answerLine: `不能与「${fam.stem}」拼成常用字`,
          isDistractor: true,
        });
      }
    }
  }

  return cards;
}

/**
 * Generates a connect-the-dots & trace paper worksheet block for a stem family.
 * Right-hand word clues are deterministically rotated/shuffled so kids actively match
 * radical meanings to words rather than drawing straight horizontal lines.
 */
export function buildPrintableWorksheetBlock(
  family: WordBuilderFamily,
  recognizedChars: Set<string>,
  skipRecognized: boolean
): PrintableWorksheetBlock | null {
  const activeCombos = skipRecognized
    ? family.combinations.filter((c) => !recognizedChars.has(c.resultChar))
    : family.combinations;

  if (activeCombos.length === 0) return null;

  const clues: PrintableWorksheetClue[] = activeCombos.map((c) => ({
    resultChar: c.resultChar,
    pinyin: c.pinyin,
    maskedWord: c.word.split(c.resultChar).join('（  ）'),
    fullWord: c.word,
    radicalSymbol: c.radicalSymbol,
  }));

  // Deterministic derangement (shift by 2 or 1 when length >= 2) so no clue sits straight across
  const n = clues.length;
  const shift = n >= 4 ? 2 : n >= 2 ? 1 : 0;
  const shuffledClues =
    shift === 0
      ? clues
      : clues.map((_, idx) => clues[(idx + shift) % n]);

  return {
    family,
    radicals: activeCombos,
    shuffledClues,
  };
}
