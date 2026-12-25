import { available, patterns, type Rule, type Format } from "./format.ts";
import { formatOf, type Round, type Player } from "./round.ts";
import { progress } from "./game.ts";
export type Prize = { name: string; rule: Rule; stage?: number };
export const orders = {
  parallel: "Todos desde o início",
  before: "Extras em ordem, depois o principal",
  after: "Principal primeiro, depois os extras",
  mixed: "Mista · objetivos agrupados por etapa",
};
export type Plan = {
  order: keyof typeof orders;
  items: Prize[];
  repeatLines?: boolean;
};
export const isLine = (rule: Rule) =>
  ["line", "row", "col", "straight", "diagonal"].includes(rule);
export const newPlan = (): Plan => ({
  order: "parallel",
  repeatLines: true,
  items: [{ name: "", rule: "full" }],
});
export function planError(p: Plan | undefined, f: Format) {
  if (!p) return "";
  if (
    !Object.hasOwn(orders, p.order) ||
    (p.repeatLines !== undefined && typeof p.repeatLines !== "boolean") ||
    !Array.isArray(p.items) ||
    !p.items.length ||
    (p.items.length > 1 && p.items[0]?.rule !== "full")
  )
    return "Plano inválido.";
  if (
    p.items.some(
      (x) =>
        typeof x?.name !== "string" || !x.name.trim() || x.name.length > 48,
    )
  )
    return "Dê um nome a cada brinde.";
  if (p.items.some((x) => !available(f).includes(x.rule)))
    return "Selecione uma regra compatível com a cartela.";
  if (
    p.order === "mixed" &&
    p.items.some(
      (x) =>
        !Number.isInteger(x.stage) ||
        !x.stage ||
        x.stage < 1 ||
        x.stage > p.items.length,
    )
  )
    return "Defina uma etapa para cada objetivo.";
  return "";
}
export function stages(plan: Plan) {
  const positions = plan.items.map((item, i) => {
    switch (plan.order) {
      case "parallel":
        return 1;
      case "before":
        return i === 0 ? plan.items.length : i;
      case "after":
        return i + 1;
      case "mixed":
        return item.stage ?? 1;
    }
  });
  const sorted = [...new Set(positions)].sort((a, b) => a - b);
  return positions.map((n) => sorted.indexOf(n) + 1);
}
export function readPlan(raw: string, f: Format) {
  try {
    const p = JSON.parse(decodeURIComponent(raw));
    if (p && !planError(p, f)) return p as Plan;
  } catch {}
}
export function awards(round: Round) {
  const items = round.plan?.items ?? [];
  const stage = round.plan ? stages(round.plan) : [];
  return items
    .map(({ name, rule }, id) => {
      const win = round.claims.find(
        (c) => c.prize === id && c.status === "Confirmado",
      );
      return {
        id,
        name,
        rule,
        stage: stage[id],
        winner: win?.name,
        at: win?.at,
      };
    })
    .sort((a, b) => a.stage - b.stage);
}
export function openPrizes(round: Round) {
  const free = awards(round).filter((a) => !a.winner);
  return free.filter((a) => a.stage === free[0].stage);
}
export function canAward(round: Round, prize?: number) {
  return !round.plan || openPrizes(round).some((p) => p.id === prize);
}

// Identify the physical line by its cells, even when prize rules overlap.
export function prizeProgress(round: Round, player: Player, rule: Rule) {
  const format = { ...formatOf(round), rule };
  const base = progress(player.card, player.marks, format);
  const used = new Set<string>();
  function candidates(p: Player, r: Rule) {
    return patterns({ ...format, rule: r })
      .map((indices) => ({
        key: indices.join(","),
        left: indices.filter((i) => p.card[i] && !p.marks.includes(p.card[i]))
          .length,
      }))
      .filter((x) => !used.has(x.key));
  }
  if (!isLine(rule) || !round.plan)
    return { ...base, reason: "", line: undefined };
  for (const c of round.claims) {
    if (
      c.name !== player.name ||
      c.status !== "Confirmado" ||
      c.prize === undefined
    )
      continue;
    const prior = round.plan.items[c.prize]?.rule;
    if (!isLine(prior)) continue;
    const key = c.line ?? candidates(c, prior).find((x) => !x.left)?.key;
    if (key) used.add(key);
  }
  const choices = candidates(player, rule);
  const reason =
    used.size && round.plan.repeatLines === false
      ? "Limite de uma linha por jogador"
      : !choices.length
        ? "Todas as linhas já premiadas"
        : "";
  return {
    ...base,
    reason,
    left: Math.min(...choices.map((x) => x.left)),
    completed: choices.filter((x) => !x.left).length,
    line: choices.find((x) => !x.left)?.key,
  };
}
