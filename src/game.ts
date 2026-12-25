export const demo = [
  3, 21, 35, 53, 69, 7, 17, 39, 59, 64, 1, 24, 0, 48, 75, 12, 30, 41, 52, 71, 9,
  26, 43, 55, 62,
];
export const letters = "BINGO".split("");
export const lines = [
  ...Array.from({ length: 5 }, (_, r) => letters.map((_, c) => 5 * r + c)),
  ...letters.map((_, c) => letters.map((_, r) => 5 * r + c)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];
export function valid(card: number[]) {
  return (
    card.length === 25 &&
    new Set(card).size === 25 &&
    card.every((n, i) =>
      i === 12
        ? n === 0
        : Number.isInteger(n) && Math.floor((n - 1) / 15) === i % 5,
    )
  );
}
export function progress(card: number[], marks: number[]) {
  const counts = lines.map(
    (line) => line.filter((i) => card[i] && !marks.includes(card[i])).length,
  );
  return {
    left: Math.min(...counts),
    completed: counts.filter((n) => !n).length,
    percent: Math.round((marks.length / 24) * 100),
  };
}
export function toggle(marks: number[], n: number) {
  return marks.includes(n) ? marks.filter((m) => m !== n) : [...marks, n];
}
