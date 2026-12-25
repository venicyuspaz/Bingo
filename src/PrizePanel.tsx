import { Gift, Plus, Trash2, Trophy } from "lucide-react";
import { Settings } from "./Settings";
import {
  rules,
  available,
  problem,
  sameCardFormat,
  type Format,
  type Rule,
} from "./format";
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

import { useState } from "react";
import { stages } from "./prizes";
import { Button } from "./ui/button";

type Kind = "single" | "sequence" | "parallel" | "mixed";
const kinds: Record<Kind, [string, string]> = {
  single: ["Simples", "Um objetivo"],
  sequence: ["Sequencial", "Um por vez"],
  parallel: ["Simultânea", "Todos juntos"],
  mixed: ["Mista", "Por etapas"],
};
type EditProps = {
  format: Format;
  plan?: Plan;
  number: number;
  save: (format: Format, plan?: Plan) => void;
  cancel?: () => void;
};
export function RoundEditor({
  format: previous,
  plan: initial,
  number,
  save,
  cancel,
}: EditProps) {
  const [distributionError, setDistributionError] = useState("");
  const [format, setFormat] = useState(previous);
  const invalid = problem(format);
  const allowed = invalid ? available(previous) : available(format);
  const options = allowed.filter((r) => r !== "full");
  const [kind, choose] = useState<Kind>(
    !initial || initial.items.length === 1
      ? "single"
      : initial.order === "mixed"
        ? "mixed"
        : initial.order === "parallel"
          ? "parallel"
          : "sequence",
  );
  const [single, setSingle] = useState<Rule>(format.rule);
  const [plan, change] = useState<Plan>(() => {
    if (!initial || initial.items.length !== 1) return initial ?? newPlan();
    return { ...newPlan(), items: [{ ...initial.items[0], rule: "full" }] };
  });
  const simple = kind === "single" || !options.length;
  const items = plan.items;
  const extra = (rule: Rule, stage = 1): Prize => ({ rule, name: "", stage });
  function pick(k: Kind) {
    if (k === kind) return;
    choose(k);
    if (k === "single") {
      return;
    }
    const list = items.map((p) => ({ ...p }));
    if (list.length === 1)
      list.push(extra(options.includes("row") ? "row" : options[0]));
    if (k === "mixed") {
      if (list.length === 2)
        list.push(
          extra(
            options.includes("col")
              ? "col"
              : (options.find((r) => r !== list[1].rule) ?? options[0]),
          ),
        );
      list.forEach((p, i) => (p.stage = i === 0 ? 2 : 1));
    }
    change({ ...plan, order: k === "sequence" ? "before" : k, items: list });
  }
  function edit(i: number, patch: Partial<Prize>) {
    const next = items.map((p, j) => (i === j ? { ...p, ...patch } : p));
    if (patch.stage) {
      const positions = stages({ ...plan, items: next });
      next.forEach((p, j) => (next[j] = { ...p, stage: positions[j] }));
    }
    change({ ...plan, items: next });
  }
  function remove(i: number) {
    const next = { ...plan, items: items.filter((_, j) => i !== j) };
    const pos = stages(next);
    change({
      ...next,
      items: next.items.map((p, j) => ({ ...p, stage: pos[j] })),
    });
  }
  const pos = stages(plan);
  const configured: Plan = {
    ...plan,
    order: simple ? "parallel" : plan.order,
    items: (simple ? items.slice(0, 1) : items).map((p, i) => ({
      ...p,
      rule: simple ? single : p.rule,
      stage: simple ? 1 : pos[i],
      name: p.name.trim() || rules[simple ? single : p.rule],
    })),
  };
  const error = invalid || planError(configured, format);
  return (
    <article className="gifts editGifts">
      <div className="row">
        <h3>Configurar jogada {number}</h3>
        {cancel && <button onClick={cancel}>Cancelar</button>}
      </div>
      <Settings
        value={format}
        change={(next) => {
          setDistributionError("");
          setFormat(next);
          if (!problem(next) && !available(next).includes(single))
            setSingle(next.rule);
        }}
      />
      {!invalid &&
        !sameCardFormat(previous, format) &&
        (number > 1 || cancel) && (
          <p>
            Ao iniciar, as cartelas serão substituídas para seguir o novo
            formato.
          </p>
        )}
      <h3>Regras da jogada</h3>
      {options.length > 0 && (
        <div className="kindGrid">
          {(Object.keys(kinds) as Kind[]).map((k) => (
            <button
              key={k}
              aria-label={kinds[k][0]}
              aria-pressed={kind === k}
              onClick={() => pick(k)}
            >
              {kinds[k][0]}
              <span>{kinds[k][1]}</span>
            </button>
          ))}
        </div>
      )}
      {simple ? (
        <label>
          Objetivo da jogada
          <select
            value={single}
            onChange={(e) => setSingle(e.target.value as Rule)}
          >
            {allowed.map((r) => (
              <option key={r} value={r}>
                {rules[r]}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <>
          <p>
            {kind === "mixed"
              ? "Os objetivos da mesma etapa valem juntos. A próxima etapa abre quando todos os objetivos atuais tiverem ganhador."
              : kind === "sequence"
                ? "Cada confirmação libera o objetivo seguinte."
                : "Todos os objetivos valem desde a primeira bola."}
          </p>
          {kind === "sequence" && (
            <label>
              Ordem dos prêmios
              <select
                value={plan.order}
                onChange={(e) =>
                  change({ ...plan, order: e.target.value as Plan["order"] })
                }
              >
                <option value="before">{orders.before}</option>
                <option value="after">{orders.after}</option>
              </select>
            </label>
          )}
        </>
      )}
      <h3>
        <Gift size={18} /> Brindes da jogada {number}
      </h3>
      <p>
        Cadastre um brinde por objetivo. Se deixar em branco, aparecerá só o
        nome do objetivo.
      </p>
      {(simple ? items.slice(0, 1) : items).map((item, i) => (
        <div key={i} className="giftField">
          <div className="row">
            <b>
              {i
                ? "Extra " + i
                : "Principal · " + rules[simple ? single : item.rule]}
            </b>
            {i > 0 && items.length > 2 && (
              <button
                aria-label={"Remover extra " + i}
                onClick={() => remove(i)}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
          {i > 0 && (
            <select
              aria-label={"Objetivo do extra " + i}
              value={item.rule}
              onChange={(e) => edit(i, { rule: e.target.value as Rule })}
            >
              {!allowed.includes(item.rule) && (
                <option disabled value={item.rule}>
                  Escolha outro objetivo
                </option>
              )}
              {options.map((r) => (
                <option key={r} value={r}>
                  {rules[r]}
                </option>
              ))}
            </select>
          )}
          <input
            aria-label={i ? "Brinde extra " + i : "Brinde principal"}
            maxLength={48}
            value={item.name}
            placeholder={i ? "Ex. Caneca" : "Ex. Cesta de chocolate"}
            onChange={(e) => edit(i, { name: e.target.value })}
          />
          {kind === "mixed" && (
            <label>
              Etapa
              <select
                aria-label={i ? "Etapa do extra " + i : "Etapa do principal"}
                value={item.stage}
                onChange={(e) => edit(i, { stage: Number(e.target.value) })}
              >
                {items.map((_, j) => (
                  <option key={j} value={j + 1}>
                    Etapa {j + 1}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      ))}
      {!simple && (
        <>
          <button
            className="addGift"
            onClick={() =>
              change({ ...plan, items: [...items, extra(options[0])] })
            }
          >
            <Plus size={16} />
            Adicionar brinde extra
          </button>
          {items.some((p) => isLine(p.rule)) && (
            <>
              <button
                role="switch"
                className="repeatLines"
                aria-checked={plan.repeatLines !== false}
                onClick={() =>
                  change({ ...plan, repeatLines: plan.repeatLines === false })
                }
              >
                Permitir ganhar em outra linha{" "}
                <span aria-hidden>
                  {plan.repeatLines !== false ? "Sim" : "Não"}
                </span>
              </button>
              <p>
                {plan.repeatLines !== false
                  ? "Cada prêmio exige uma linha diferente."
                  : "Um prêmio de linha por pessoa."}{" "}
                Todos seguem na disputa pela cartela cheia.
              </p>
            </>
          )}
          <section className="stageList">
            <b>Ordem da jogada</b>
            {[...new Set(pos)]
              .sort((a, b) => a - b)
              .map((n) => (
                <div key={n}>
                  <strong>{n}</strong>
                  <div>
                    {configured.items
                      .filter((x) => x.stage === n)
                      .map((x, i) => (
                        <div key={i}>
                          {rules[x.rule]}
                          {x.name !== rules[x.rule] ? " · " + x.name : ""}
                        </div>
                      ))}
                  </div>
                </div>
              ))}
          </section>
        </>
      )}
      {distributionError && (
        <p className="bad" role="alert">
          {distributionError}
        </p>
      )}
      {error && !invalid && <p className="bad">{error}</p>}
      <Button
        disabled={!!error}
        onClick={() => {
          try {
            save(
              { ...format, rule: simple ? single : "full" },
              simple && !items[0].name.trim() ? undefined : configured,
            );
          } catch (e) {
            setDistributionError((e as Error).message);
          }
        }}
      >
        Iniciar jogada
      </Button>
    </article>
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
        Jogada {number} · {open.length ? "Etapa " + open[0].stage : "Concluída"}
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
                  Etapa {a.stage} · {a.id === 0 ? "Principal · " : ""}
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
