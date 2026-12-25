import { demo, letters, progress } from "./game.ts";
export type Player = {
  example?: boolean;
  name: string;
  card: number[];
  marks: number[];
};
export type Claim = Player & {
  at: number;
  status: "Em análise" | "Confirmado" | "Recusado";
};
export type Round = {
  closed?: boolean;
  draws: number[];
  full: boolean;
  players: Player[];
  claims: Claim[];
};
export const label = (n: number) => letters[Math.floor((n - 1) / 15)] + n;
export function review(player: Player, draws: number[], full: boolean) {
  const { card, marks } = player;
  const hits = card.filter((n) => n && draws.includes(n));
  const wrong = marks.filter((n) => !hits.includes(n));
  const missed = hits.filter((n) => !marks.includes(n));
  const correct = hits.filter((n) => marks.includes(n));
  const remaining = (values: number[]) =>
    full ? 24 - values.length : progress(card, values).left;
  return {
    hits,
    wrong,
    missed,
    correct,
    left: remaining(hits),
    valid: remaining(correct) === 0 && wrong.length === 0,
  };
}
export function claim(player: Player, draws: number[]): Claim {
  return { ...player, at: draws.length, status: "Em análise" };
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
