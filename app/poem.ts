const elongationLetters = new Set('فبتقضصسشن');
const canJoinForward = /[بتثجحخسشصضطظعغفقكلمنهىيئ]/;
const isMark = /\p{M}/u;

/** Adds restrained kashida only at connected joins, preserving Arabic diacritics. */
export function shapeVerse(verse: string) {
  return verse.split(/(\s+)/u).map((word) => {
    if (!word || /^\s+$/u.test(word)) return word;
    const chars = Array.from(word);
    const bases: number[] = [];
    chars.forEach((char, index) => { if (!isMark.test(char)) bases.push(index); });
    if (bases.length < 4) return word;

    const eligible: number[] = [];
    for (let i = 1; i < bases.length - 1; i++) {
      const before = chars[bases[i - 1]];
      const current = chars[bases[i]];
      // Both sides must be joinable; this avoids stretched strokes after letters like ا، د، ر، ز، و.
      if (canJoinForward.test(before) && elongationLetters.has(current)) eligible.push(bases[i]);
    }
    if (!eligible.length) return word;

    const chosen = new Set<number>([eligible[Math.floor(eligible.length / 2)]]);
    if (bases.length >= 8 && eligible.length >= 4) chosen.add(eligible[Math.floor(eligible.length / 4)]);
    let result = '';
    chars.forEach((char, index) => {
      result += char;
      // Keep vowel marks attached to their base before inserting the elongation glyph.
      if (chosen.has(index)) {
        let next = index + 1;
        while (next < chars.length && isMark.test(chars[next])) next++;
        if (next < chars.length) result += '\u0640';
      }
    });
    return result;
  }).join('');
}

