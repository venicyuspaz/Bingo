import { patterns, ballLabel, classic, rules } from "./format.ts";
import { formatOf, type Round, type Player } from "./round.ts";
import { awards, orders } from "./prizes.ts";

export function summarize(
  round: Round,
  me: Player,
  number: number,
  groupName?: string,
) {
  const { draws, claims, full } = round;
  const format = formatOf(round);
  const lines = patterns(format);
  const rows = [me, ...round.players]
    .filter((p) => p.name)
    .map(({ name, card }) => {
      const options = full
        ? [card]
        : lines.map((line) => line.map((i) => card[i]));
      const missing = options
        .map((set) => set.filter((n) => n && !draws.includes(n)))
        .sort((a, b) => a.length - b.length)[0];
      const at = claims.find(
        (c) =>
          c.name === name &&
          c.status === "Confirmado" &&
          (!round.plan || c.prize === 0),
      )?.at;
      return {
        name,
        missing,
        at,
        hits: card.filter((n) => n && draws.includes(n)).length,
      };
    })
    .sort(
      (a, b) =>
        Number(!!b.at) - Number(!!a.at) ||
        a.missing.length - b.missing.length ||
        b.hits - a.hits,
    );
  return {
    gifts: awards(round),
    order: round.plan?.order,
    number,
    groupName,
    format,
    rows,
    full,
    count: draws.length,
    date: new Date().toISOString(),
  };
}
export type Report = ReturnType<typeof summarize>;
export function awardText(a: Report["gifts"][number]) {
  return (
    (a.stage ? "Etapa " + a.stage + " · " : "") +
    (a.id === 0 ? "Principal" : "Extra " + a.id) +
    " · " +
    a.name +
    " · " +
    rules[a.rule] +
    " — " +
    (a.winner ? a.winner + " (" + a.at + "ª bola)" : "Sem ganhador")
  );
}
export type Row = Report["rows"][number];
export function result(row: Row, format = classic) {
  if (row.at) return "Vitória confirmada na " + row.at + "ª bola";
  if (!row.missing.length) return "Completou sem vitória confirmada";
  return (
    (row.missing.length === 1
      ? "Por uma bola"
      : "Faltaram " + row.missing.length) +
    " · " +
    row.missing.map((n) => ballLabel(n, format)).join(", ")
  );
}
export const dateLabel = (r: Report) =>
  new Date(r.date).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
export const rule = (r: Report) =>
  r.order === "mixed"
    ? "Jogada mista"
    : r.full
      ? "Cartela cheia"
      : rules[r.format?.rule ?? "line"];
export function summaryText(r: Report) {
  return [
    (r.groupName || "Bingo") + " • Rodada " + r.number + " • " + dateLabel(r),
    rule(r) + " • " + r.count + " bolas",
    ...(r.gifts?.length
      ? [orders[r.order ?? "parallel"], ...r.gifts.map(awardText)]
      : []),
    ...r.rows.map(
      (row) => (row.at ? "🏆 " : "") + row.name + " — " + result(row, r.format),
    ),
  ].join("\n");
}
