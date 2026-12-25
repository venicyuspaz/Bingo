import { available, type Rule, type Format } from "./format.ts";
import type { Round } from "./round.ts";
export type Prize = { name: string; rule: Rule };
export const orders = {
  parallel: "Todos desde o início",
  before: "Extras em ordem, depois o principal",
  after: "Principal primeiro, depois os extras",
};
export type Plan = { order: keyof typeof orders; items: Prize[] };
export const newPlan = (): Plan => ({
  order: "parallel",
  items: [{ name: "", rule: "full" }],
});
export function planError(p: Plan | undefined, f: Format) {
  if (!p) return "";
  if (
    !Object.hasOwn(orders, p.order) ||
    !Array.isArray(p.items) ||
    !p.items.length ||
    p.items[0]?.rule !== "full"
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
  return "";
}
export function readPlan(raw: string, f: Format) {
  try {
    const p = JSON.parse(decodeURIComponent(raw));
    if (p && !planError(p, f)) return p as Plan;
  } catch {}
}
export function awards(round: Round) {
  const items = round.plan?.items ?? [];
  return items.map(({ name, rule }, id) => {
    const win = round.claims.find(
      (c) => c.prize === id && c.status === "Confirmado",
    );
    return { id, name, rule, winner: win?.name, at: win?.at };
  });
}
export function openPrizes(round: Round) {
  const free = awards(round).filter((a) => !a.winner);
  if (round.plan?.order === "before")
    return [free.find((a) => a.id !== 0) ?? free[0]].filter(Boolean);
  if (round.plan?.order === "after") return free.slice(0, 1);
  return free;
}
export function canAward(round: Round, prize?: number) {
  return !round.plan || openPrizes(round).some((p) => p.id === prize);
}
