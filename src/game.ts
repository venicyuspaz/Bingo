import { classic, patterns, shape, range, type Format } from "./format.ts";
export const demo = [
  3, 21, 35, 53, 69, 7, 17, 39, 59, 64, 1, 24, 0, 48, 75, 12, 30, 41, 52, 71, 9,
  26, 43, 55, 62,
];
export function valid(card: number[], f = classic) {
  const { size, ticket, center } = shape(f);
  const nums = card.filter(Boolean);
  if (
    card.length !== size ||
    nums.length !== f.count ||
    new Set(nums).size !== nums.length
  )
    return false;
  if (
    ticket &&
    patterns({ ...f, rule: "row" }).some(
      (row) => row.filter((i) => card[i]).length !== 5,
    )
  )
    return false;
  return card.every((n, i) => {
    if (!n) return n === 0 && (ticket || i === center);
    const [low, high] = range(f, i % f.cols);
    return i !== center && Number.isInteger(n) && n >= low && n <= high;
  });
}
export function progress(card: number[], marks: number[], f: Format = classic) {
  const counts = patterns(f).map(
    (line) => line.filter((i) => card[i] && !marks.includes(card[i])).length,
  );
  return {
    left: Math.min(...counts),
    completed: counts.filter((n) => !n).length,
    percent: Math.round((marks.length / f.count) * 100),
  };
}
export function toggle(marks: number[], n: number) {
  return marks.includes(n) ? marks.filter((m) => m !== n) : [...marks, n];
}
