import { example, range, seq, type Format } from "./format.ts";

function randomIndex(size: number) {
  const limit = 2 ** 32 - (2 ** 32 % size);
  const value = new Uint32Array(1);
  do crypto.getRandomValues(value);
  while (value[0] >= limit);
  return value[0] % size;
}

export function deal(f: Format, used: Set<string>) {
  const template = example(f);
  for (let attempt = 0; attempt < 128; attempt++) {
    const pools = new Map<number, number[]>();
    const card = template.map((cell, i) => {
      if (!cell) return 0;
      const column = f.layout === "open" ? 0 : i % f.cols;
      let pool = pools.get(column);
      if (!pool) {
        const [first, last] = range(f, column);
        pool = seq(last - first + 1).map((n) => n + first);
        pools.set(column, pool);
      }
      return pool.splice(randomIndex(pool.length), 1)[0];
    });
    const key = card.join(",");
    if (!used.has(key)) {
      used.add(key);
      return card;
    }
  }
  throw new Error(
    "Não foi possível distribuir cartelas diferentes. Aumente a gaiola ou altere o formato.",
  );
}
