import { classic, example, type Format } from "./format";
import { demo } from "./game";
import { start, type Round, type Player } from "./round";
export type Game = Player & {
  reports?: import("./report").Report[];
  example: boolean;
  round: Round;
  owner?: string;
  named?: boolean;
};
export const codePattern = /^[A-Z0-9]{6}$/;
export function read(code: string): Game {
  const saved = localStorage.getItem("bingo:" + code);
  return saved
    ? { name: "Você", round: start(!code), ...JSON.parse(saved) }
    : {
        name: "Você",
        round: start(!code),
        card: demo,
        marks: code ? [] : [3, 17, 52, 7, 48, 41, 71],
        example: true,
      };
}

export function switchPlayer(game: Game, name: string): Game {
  const same = (p: Player) =>
    p.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR");
  if (same(game)) return game;
  const { round } = game;
  const player = round.players.find(same);
  const others = round.players.filter((p) => !same(p));
  if (game.name)
    others.push({
      name: game.name,
      card: game.card,
      marks: game.marks,
      example: game.example,
    });
  return {
    ...game,
    name: player?.name ?? name,
    card: player?.card ?? example(round.format ?? classic),
    marks: player?.marks ?? [],
    example: player?.example ?? true,
    round: { ...round, players: others },
  };
}

export function createGroup(name: string, format = classic) {
  let code = "";
  do {
    code = crypto.randomUUID().slice(0, 6).toUpperCase();
  } while (localStorage.getItem("bingo:" + code));
  return {
    code,
    game: {
      ...read(code),
      name: "",
      owner: name,
      card: example(format),
      round: { ...start(false, format.rule === "full"), format },
    },
  };
}
export function joinGroup(code: string, name: string, format?: Format) {
  const game = read(code);
  if (format && !localStorage.getItem("bingo:" + code)) {
    game.card = example(format);
    game.round = { ...start(false, format.rule === "full"), format };
  }
  if (!game.owner && !game.named) {
    return {
      code,
      game: {
        ...game,
        name,
        named: true,
        round: {
          ...game.round,
          claims: game.round.claims.map((c) =>
            c.name === "Você" ? { ...c, name } : c,
          ),
        },
      },
    };
  }
  return { code, game: switchPlayer(game, name) };
}
