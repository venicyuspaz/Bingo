import { Gift, Plus, Trash2, Trophy } from "lucide-react";
import { rules, available, type Format, type Rule } from "./format";
import {
  awards,
  newPlan,
  orders,
  openPrizes,
  planError,
  isLine,
  prizeProgress,
  type Plan,
  type Prize,
} from "./prizes";
import { type Round, type Player } from "./round";
import "./prizes.css";

type EditProps = { format: Format; plan?: Plan; change: (p?: Plan) => void };
export function PrizeEditor({ format, plan, change }: EditProps) {
  if (!plan)
    return (
      <button
        className="addGift"
        type="button"
        onClick={() => change(newPlan())}
      >
        <Gift size={18} />
        Cadastrar brindes
      </button>
    );
  const options = available(format).filter((r) => r !== "full");
  function edit(i: number, patch: Partial<Prize>) {
    change({
      ...plan!,
      items: plan!.items.map((p, j) => (i === j ? { ...p, ...patch } : p)),
    });
  }
  return (
    <section className="gifts editGifts">
      <div className="row">
        <h3>Brindes da rodada</h3>
        <button type="button" onClick={() => change(undefined)}>
          Sem brindes
        </button>
      </div>
      <p>
        O principal exige cartela cheia. Os extras usam o mesmo sorteio e mantêm
        as marcas.
      </p>
      {plan.items.map((item, i) => (
        <div key={i} className="giftField">
          <div className="row">
            <b>{i ? "Extra " + i : "Principal · Cartela cheia"}</b>
            {i > 0 && (
              <button
                type="button"
                aria-label={"Remover extra " + i}
                onClick={() =>
                  change({
                    ...plan,
                    items: plan.items.filter((_, j) => i !== j),
                  })
                }
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
          <input
            aria-label={i ? "Brinde extra " + i : "Brinde principal"}
            maxLength={48}
            value={item.name}
            placeholder={i ? "Ex. Caixa de bombons" : "Ex. Cesta de Natal"}
            onChange={(e) => edit(i, { name: e.target.value })}
          />
          {i > 0 && (
            <select
              aria-label={"Objetivo do extra " + i}
              value={item.rule}
              onChange={(e) => edit(i, { rule: e.target.value as Rule })}
            >
              {options.map((r) => (
                <option key={r} value={r}>
                  {rules[r]}
                </option>
              ))}
            </select>
          )}
        </div>
      ))}
      {options.length > 0 ? (
        <button
          className="addGift"
          type="button"
          onClick={() =>
            change({
              ...plan,
              items: [
                ...plan.items,
                {
                  name: "",
                  rule: options.includes("row") ? "row" : options[0],
                },
              ],
            })
          }
        >
          <Plus size={16} />
          Adicionar brinde extra
        </button>
      ) : (
        <p>Para extras, use uma grade com linhas completas.</p>
      )}
      {plan.items.length > 1 && (
        <label>
          Ordem dos prêmios
          <select
            value={plan.order}
            onChange={(e) =>
              change({ ...plan, order: e.target.value as Plan["order"] })
            }
          >
            {Object.entries(orders).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
        </label>
      )}
      {plan.items.some((p) => isLine(p.rule)) && (
        <>
          <button
            type="button"
            role="switch"
            className="repeatLines"
            aria-checked={plan.repeatLines !== false}
            onClick={() =>
              change({ ...plan, repeatLines: plan.repeatLines === false })
            }
          >
            Permitir ganhar em outra linha{" "}
            <span aria-hidden="true">
              {plan.repeatLines !== false ? "Sim" : "Não"}
            </span>
          </button>
          <p>
            {plan.repeatLines !== false
              ? "Cada novo prêmio exige uma linha diferente."
              : "Cada pessoa pode ganhar só um prêmio de linha nesta rodada."}{" "}
            Vale para horizontais, verticais e diagonais. A cartela cheia
            continua valendo.
          </p>
        </>
      )}
      {planError(plan, format) && <p role="alert">{planError(plan, format)}</p>}
    </section>
  );
}
export function PrizeBoard({
  round,
  player,
  number,
}: {
  round: Round;
  player?: Player;
  number: number;
}) {
  if (!round.plan) return null;
  const open = openPrizes(round);
  return (
    <article className="gifts">
      <h3>
        <Gift size={18} />
        Brindes · Rodada {number}
      </h3>
      {round.plan.items.length > 1 && <p>{orders[round.plan.order]}</p>}
      {round.plan.items.filter((p) => isLine(p.rule)).length > 1 && (
        <p>
          {round.plan.repeatLines === false
            ? "Um prêmio de linha por jogador"
            : "Pode ganhar de novo com outra linha"}
        </p>
      )}
      {awards(round).map((a) => {
        const live = open.some((o) => o.id === a.id);
        const state = player ? prizeProgress(round, player, a.rule) : undefined;
        const left = state?.left;
        return (
          <div className="giftItem" key={a.id}>
            <div>
              {a.id === 0 ? <Trophy size={18} /> : <Gift size={17} />}
              <div>
                <b>{a.name}</b>
                <span>
                  {a.id === 0 ? "Principal · " : ""}
                  {rules[a.rule]}
                </span>
              </div>
            </div>
            <strong className={a.winner ? "ok" : ""}>
              {a.winner ??
                (state?.reason
                  ? "Limite atingido"
                  : !live
                    ? "Aguarde"
                    : left === undefined
                      ? "Em jogo"
                      : left === 0
                        ? "Bingo!"
                        : left === 1
                          ? "Falta 1"
                          : "Faltam " + left)}
            </strong>
          </div>
        );
      })}
    </article>
  );
}
