const elongationLetters = new Set('فبتقضصسشن');

/** Adds subtle Arabic kashida only after the letter forms selected for this design. */
export function shapeVerse(verse: string, index = 0) {
  let stretched = 0;
  return Array.from(verse).map((letter, position, letters) => {
    const internal = position > 0 && position < letters.length - 1;
    const spaced = letters[position + 1] === ' ' || letters[position - 1] === ' ';
    if (internal && !spaced && stretched < 2 && elongationLetters.has(letter) && (position + index) % 2 === 0) {
      stretched++;
      return `${letter}\u0640`;
    }
    return letter;
  }).join('');
}
