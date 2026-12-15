const elongationLetters = new Set('فبتقضصسشن');

/** Adds subtle Arabic kashida only after the letter forms selected for this design. */
export function shapeVerse(verse: string, index = 0) {
  let stretched = false;
  return Array.from(verse).map((letter, position, letters) => {
    if (!stretched && position > 0 && position < letters.length - 1 && elongationLetters.has(letter) && index % 2 === 0) {
      stretched = true;
      return `${letter}\u0640`;
    }
    return letter;
  }).join('');
}
