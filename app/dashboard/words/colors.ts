// Deep, saturated colours shared by the word list and the word detail page.
// 17 distinct hues, ordered so neighbouring list cards differ sharply.
export const wordColors = [
  "bg-rose-700",
  "bg-sky-700",
  "bg-amber-700",
  "bg-violet-700",
  "bg-emerald-700",
  "bg-orange-700",
  "bg-indigo-700",
  "bg-lime-700",
  "bg-fuchsia-700",
  "bg-teal-700",
  "bg-red-700",
  "bg-cyan-700",
  "bg-yellow-700",
  "bg-purple-700",
  "bg-green-700",
  "bg-pink-700",
  "bg-blue-700",
];

// Stable colour for a word (same word → same colour on the detail page).
export function colorForTerm(term: string) {
  let hash = 0;
  for (let i = 0; i < term.length; i++) {
    hash = (hash * 31 + term.charCodeAt(i)) % 100000;
  }
  return wordColors[hash % wordColors.length];
}
