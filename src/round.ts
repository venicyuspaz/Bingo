import { demo, progress } from "./game.ts";
export type Player = {
  example?: boolean;
  name: string;
  card: number[];
  marks: number[];
};
export type Claim = Player & {
  line?: string;
  prize?: number;
  at: number;
  status: "Em análise" | "Confirmado" | "Recusado";
};
export type Round = {
  plan?: import("./prizes.ts").Plan;
  preparing?: boolean;
  closed?: boolean;
  format?: Format;
  draws: number[];
  full: boolean;
  players: Player[];
  claims: Claim[];
};
import { classic, type Format } from "./format.ts";
export function formatOf(round: Round) {
  const format = round.format ?? classic;
  return round.full ? { ...format, rule: "full" as const } : format;
}
export function review(
  player: Player,
  draws: number[],
  full: boolean,
  format = classic,
) {
  const { card, marks } = player;
  const hits = card.filter((n) => n && draws.includes(n));
  const wrong = marks.filter((n) => !hits.includes(n));
  const missed = hits.filter((n) => !marks.includes(n));
  const correct = hits.filter((n) => marks.includes(n));
  const remaining = (values: number[]) =>
    full ? format.count - values.length : progress(card, values, format).left;
  return {
    hits,
    wrong,
    missed,
    correct,
    left: remaining(hits),
    valid: remaining(correct) === 0 && wrong.length === 0,
  };
}
export function claim(player: Player, draws: number[], prize?: number): Claim {
  return { ...player, prize, at: draws.length, status: "Em análise" };
}
export function start(sample = false, full = false): Round {
  if (!sample) return { draws: [], full, players: [], claims: [] };
  const draws = [7, 48, 41, 71, 3, 17, 52, 62];
  const players = [
    {
      name: "Maria",
      card: demo.map((n) => (n === 21 ? 22 : n)),
      marks: [3, 17, 52, 62, 7],
    },
    {
      name: "Carlos",
      card: demo.map((n) => (n === 62 ? 65 : n)),
      marks: [3, 17, 52, 65, 48],
    },
    {
      name: "Ana",
      card: demo.map((n) => (n === 3 ? 5 : n === 17 ? 19 : n)),
      marks: [7, 48, 41, 71, 52, 62],
    },
  ];
  return {
    draws,
    full: false,
    players,
    claims: players.slice(0, 2).map((p) => claim(p, draws)),
  };
}
