export const rules = {
  line: "Linha, coluna ou diagonal",
  row: "Linha horizontal",
  col: "Coluna vertical",
  diagonal: "Diagonal",
  straight: "Horizontal ou vertical",
  double: "Duas linhas horizontais",
  corners: "Quatro cantos",
  full: "Cartela cheia",
};
export type Rule = keyof typeof rules;
export type Format = {
  balls: number;
  count: number;
  cols: number;
  free: boolean;
  layout: "bands" | "ticket" | "open";
  rule: Rule;
};
export const classic: Format = {
  balls: 75,
  count: 24,
  cols: 5,
  free: true,
  layout: "bands",
  rule: "line",
};
export const presets: Record<string, Format> = {
  "60": {
    balls: 60,
    count: 20,
    cols: 5,
    free: false,
    layout: "bands",
    rule: "full",
  },
  "75": classic,
  "80": {
    balls: 80,
    count: 16,
    cols: 4,
    free: false,
    layout: "bands",
    rule: "line",
  },
  "90": {
    balls: 90,
    count: 15,
    cols: 9,
    free: false,
    layout: "ticket",
    rule: "row",
  },
  custom: {
    balls: 60,
    count: 20,
    cols: 5,
    free: false,
    layout: "open",
    rule: "full",
  },
};
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export function shape(f: Format) {
  const ticket = f.layout === "ticket";
  const size = ticket ? 27 : f.count + Number(f.free);
  const rows = Math.ceil(size / f.cols);
  const center = f.free ? (size - 1) / 2 : -1;
  const headers =
    f.layout === "bands" && f.cols === 5
      ? "BINGO".split("")
      : seq(f.cols).map((i) => String(i + 1));
  return { rows, size, center, ticket, headers };
}
export function available(f: Format): Rule[] {
  const { rows, size, ticket } = shape(f);
  if (ticket) return ["row", "double", "full"];
  if (size % f.cols || f.cols < 2) return ["full"];
  return [
    ...(rows === f.cols ? ["line" as const] : []),
    "row",
    ...(rows >= 2 ? ["col" as const, "straight" as const] : []),
    ...(rows === f.cols ? ["diagonal" as const] : []),
    ...(rows >= 2 ? ["corners" as const] : []),
    "full",
  ];
}
export function problem(f: Format) {
  if (!Number.isInteger(f.balls) || f.balls < 1 || f.balls > 999)
    return "Use de 1 a 999 bolas.";
  if (!Number.isInteger(f.count) || f.count < 1 || f.count > 100)
    return "Use de 1 a 100 números por cartela.";
  if (f.count > f.balls)
    return "A cartela não pode ter mais números que a gaiola.";
  if (!Number.isInteger(f.cols) || f.cols < 1 || f.cols > 10)
    return "Use de 1 a 10 colunas.";
  if (
    typeof f.free !== "boolean" ||
    !["bands", "ticket", "open"].includes(f.layout)
  )
    return "Formato inválido.";
  if (
    f.layout === "ticket" &&
    (f.free || f.count !== 15 || f.cols !== 9 || f.balls !== 90)
  )
    return "Modelo de 90 bolas inválido.";
  const { rows, size } = shape(f);
  if (
    f.free &&
    (rows % 2 !== 1 ||
      f.cols % 2 !== 1 ||
      size % f.cols ||
      rows < 3 ||
      f.cols < 3)
  )
    return "O centro livre exige uma grade completa com linhas e colunas ímpares, de pelo menos 3 × 3.";
  if (f.layout === "bands" && Math.floor(f.balls / f.cols) < rows)
    return "Aumente a gaiola ou use números sem faixa por coluna.";
  return available(f).includes(f.rule) ? "" : "Escolha uma regra compatível.";
}
export function range(f: Format, c: number) {
  if (f.layout === "ticket")
    return [c === 0 ? 1 : c * 10, c === 8 ? 90 : c * 10 + 9];
  if (f.layout === "open") return [1, f.balls];
  return [
    1 + Math.floor((c * f.balls) / f.cols),
    Math.floor(((c + 1) * f.balls) / f.cols),
  ];
}
export const sameCardFormat = (a: Format, b: Format) =>
  a.balls === b.balls &&
  a.count === b.count &&
  a.cols === b.cols &&
  a.layout === b.layout &&
  a.free === b.free;
export function example(f: Format) {
  const { center, size, ticket } = shape(f);
  let next = 1;
  return seq(size).map((i) => {
    const c = i % f.cols,
      r = Math.floor(i / f.cols);
    if (i === center || (ticket && (c + 9 - r * 3) % 9 >= 5)) return 0;
    return f.layout === "open" ? next++ : range(f, c)[0] + r;
  });
}
export function patterns(f: Format) {
  const { rows, size } = shape(f);
  const w = f.cols;
  if (f.rule === "full") return [seq(size)];
  if (f.rule === "corners") return [[0, w - 1, size - w, size - 1]];
  const horizontal = seq(rows).map((r) => seq(w).map((c) => r * w + c));
  if (f.rule === "row") return horizontal;
  if (f.rule === "double")
    return horizontal.map((_, i) =>
      horizontal.filter((_, j) => j !== i).flat(),
    );
  const vertical = seq(w).map((c) => seq(rows).map((r) => r * w + c));
  if (f.rule === "col") return vertical;
  if (f.rule === "straight") return [...horizontal, ...vertical];
  const diagonals = [
    seq(w).map((i) => i * (w + 1)),
    seq(w).map((i) => (i + 1) * (w - 1)),
  ];
  return f.rule === "diagonal"
    ? diagonals
    : [...horizontal, ...vertical, ...diagonals];
}
export const description = (f: Format) =>
  f.balls +
  " bolas · " +
  f.count +
  " números · " +
  shape(f).rows +
  " × " +
  f.cols +
  (f.free ? " · Centro livre" : "");
export function ballLabel(n: number, f = classic) {
  if (f.layout !== "bands" || f.cols !== 5) return String(n);
  return "BINGO"[Math.ceil((n * 5) / f.balls) - 1] + n;
}
export function grid(f: Format) {
  return {
    gridTemplateColumns:
      "repeat(" +
      f.cols +
      ", minmax(" +
      (f.cols > 5 ? (f.balls > 99 ? 36 : 28) : 0) +
      "px,1fr))",
  };
}
export function encode(f: Format) {
  return [f.balls, f.count, f.cols, +f.free, f.layout, f.rule].join("-");
}
export function decode(raw: string | null) {
  if (!raw) return undefined;
  const [balls, count, cols, free, layout, rule] = raw.split("-");
  const f = {
    balls: +balls,
    count: +count,
    cols: +cols,
    free: free === "1",
    layout,
    rule,
  } as Format;
  if (!problem(f) && encode(f) === raw) return f;
}
