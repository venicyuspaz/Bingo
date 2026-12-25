import { useState } from "react";
import {
  Check,
  ChevronRight,
  Undo2,
  Plus,
  Trophy,
  ClipboardCheck,
  X,
} from "lucide-react";
import { Button } from "./ui/button";
import { rules, available, ballLabel, grid, shape, type Rule } from "./format";
import { formatOf, review, type Round, type Player, type Claim } from "./round";
import "./organizer.css";
import { summarize, type Report, dateLabel, rule } from "./report";
import { ReportView } from "./ReportView";
import { PrizeBoard, PrizeEditor } from "./PrizePanel";
import {
  canAward,
  planError,
  prizeProgress,
  isLine,
  type Plan,
} from "./prizes";

type Props = {
  reports: Report[];
  finish: (r: Report) => void;
  round: Round;
  me: Player;
  update: (r: Round) => void;
  reset: (sample: boolean, mode: Rule, plan?: Plan) => void;
  demo: boolean;
};
export function Organizer({
  round,
  me,
  update,
  reset,
  demo,
  reports,
  finish,
}: Props) {
  const [archive, showArchive] = useState(false);
  const [past, openPast] = useState<Report | null>(null);
  const [preview, showPreview] = useState<Report | null>(null);
  const { draws, claims, players, full } = round;
  const f = formatOf(round);
  const { headers: letters, center } = shape(f);
  const label = (n: number) => ballLabel(n, f);
  const [ball, setBall] = useState("");
  const [selected, select] = useState<Player | Claim | null>(null);
  const [setup, configure] = useState(false);
  const [mode, setMode] = useState(f.rule);
  const [plan, setPlan] = useState(round.plan);
  const prizeName = (c: Claim) =>
    c.prize === undefined ? undefined : round.plan?.items[c.prize]?.name;
  const last = draws.at(-1);
  const n = Number(ball);
  const duplicate = draws.includes(n);
  const pending = claims.filter((c) => c.status === "Em análise");
  const winners = claims.filter((c) => c.status === "Confirmado");
  const results = [me, ...players]
    .map((player) => ({ player, ...review(player, draws, full, f) }))
    .sort((a, b) => a.left - b.left);
  const canUndo = last && claims.every((c) => c.at < draws.length);
  if (past)
    return (
      <>
        <button className="archives" onClick={() => openPast(null)}>
          Voltar ao histórico
        </button>
        <ReportView report={past} />
      </>
    );
  if (archive)
    return (
      <article>
        <div className="row">
          <h3>Relatórios do grupo</h3>
          <button onClick={() => showArchive(false)}>Voltar</button>
        </div>
        <p>Salvos neste navegador, sem fotos ou cartelas no relatório.</p>
        {reports.map((r) => (
          <button
            className="archiveItem"
            key={r.number}
            onClick={() => openPast(r)}
          >
            <div>
              Rodada {r.number} · {rule(r)}
              <span>
                {dateLabel(r)} ·{" "}
                {r.gifts?.length
                  ? r.gifts.filter((p) => p.winner).length
                  : r.rows.filter((p) => p.at).length}{" "}
                vitórias
              </span>
            </div>
            <ChevronRight size={17} />
          </button>
        ))}
      </article>
    );
  if (preview)
    return (
      <>
        <ReportView report={preview} preview />
        <p>
          Ao encerrar, as marcações e os sorteios desta rodada serão bloqueados.
        </p>
        <Button
          className="finish"
          onClick={() => {
            finish({ ...preview, date: new Date().toISOString() });
            showPreview(null);
            setBall("");
            window.scrollTo(0, 0);
          }}
        >
          Encerrar e salvar relatório
        </Button>
        <button className="newRound" onClick={() => showPreview(null)}>
          Continuar jogando
        </button>
      </>
    );
  function decide(c: Claim, status: Claim["status"]) {
    const rule =
      c.prize === undefined ? undefined : round.plan?.items[c.prize]?.rule;
    const state =
      rule && isLine(rule) ? prizeProgress(round, c, rule) : undefined;
    if (
      status === "Confirmado" &&
      (!canAward(round, c.prize) || state?.reason || state?.left)
    )
      return;
    update({
      ...round,
      claims: claims.map((item) =>
        item === c
          ? {
              ...item,
              status,
              line: status === "Confirmado" ? state?.line : undefined,
            }
          : item,
      ),
    });
    select(null);
  }
  if (selected) {
    const request = "at" in selected ? selected : null;
    const target =
      request?.prize === undefined
        ? undefined
        : round.plan?.items[request.prize];
    const objective = target?.rule ?? f.rule;
    const eligible = canAward(round, request?.prize);
    const line =
      request?.status === "Em análise" && target && isLine(objective)
        ? prizeProgress(round, selected, objective)
        : undefined;
    const snapshot = draws.slice(0, request?.at ?? draws.length);
    const {
      valid: matches,
      wrong,
      correct,
      missed,
      left,
    } = review(selected, snapshot, objective === "full", {
      ...f,
      rule: objective,
    });
    const valid = matches && !line?.reason && !line?.left;
    return (
      <article className="audit">
        <div className="row">
          <h3>Conferência · {selected.name}</h3>
          <button onClick={() => select(null)}>
            <X size={16} />
            Voltar
          </button>
        </div>
        <p>
          {target && <b>{target.name} · </b>}
          {rules[objective]} · {snapshot.length} bolas{" "}
          {request ? "no pedido" : "até agora"}
        </p>
        {request?.status === "Em análise" && !eligible && (
          <p className="bad">
            Este brinde já foi atribuído. Recuse o pedido duplicado.
          </p>
        )}
        {line?.reason && <p className="bad">{line.reason}</p>}
        {matches && !!line?.left && !line.reason && (
          <p className="bad">
            A linha já foi premiada. É preciso completar outra.
          </p>
        )}
        <h2 className={valid ? "ok" : "bad"}>
          {valid ? "Bingo válido" : "Bingo inválido"}
        </h2>
        <div>
          {correct.length} marcas corretas ·{" "}
          {left === 0
            ? "Objetivo atingido no sorteio"
            : "Faltam " + left + " no sorteio"}
        </div>
        {wrong.length > 0 && (
          <div className="bad">Não saíram: {wrong.map(label).join(", ")}</div>
        )}
        {missed.length > 0 && (
          <div className="missed">
            Saíram sem marca: {missed.map(label).join(", ")}
          </div>
        )}
        <div
          className={f.cols > 5 ? "matrix compact" : "matrix"}
          style={grid(f)}
        >
          {letters.map((l) => (
            <b key={l}>{l}</b>
          ))}
          {selected.card.map((v, i) => (
            <span
              key={i}
              className={
                wrong.includes(v)
                  ? "errorCell"
                  : correct.includes(v)
                    ? "hitCell"
                    : missed.includes(v)
                      ? "missCell"
                      : ""
              }
            >
              {v || (i === center ? "★" : "")}
              {wrong.includes(v) ? " ×" : correct.includes(v) ? " ✓" : ""}
            </span>
          ))}
        </div>
        <p>
          Verde indica acerto, vermelho indica marca indevida e amarelo indica
          número sorteado sem marca.
        </p>
        <details>
          <summary>Bolas consideradas</summary>
          {snapshot.map(label).join(" · ") || "Nenhuma"}
        </details>
        {request?.status === "Em análise" ? (
          <>
            <Button
              disabled={!valid || !eligible}
              onClick={() => decide(request, "Confirmado")}
            >
              <Check />
              Confirmar vitória
            </Button>
            <button
              className="reject"
              onClick={() => decide(request, "Recusado")}
            >
              Recusar pedido
            </button>
          </>
        ) : request ? (
          <h3>Pedido · {request.status}</h3>
        ) : (
          <p>
            A conferência da cartela é uma prévia. Para registrar a vitória, o
            jogador deve pedir bingo.
          </p>
        )}
      </article>
    );
  }
  return (
    <div className="host">
      {!!reports.length && (
        <button className="archives" onClick={() => showArchive(true)}>
          Histórico de relatórios ({reports.length})
        </button>
      )}
      {round.closed ? (
        <ReportView report={reports[0]} />
      ) : (
        <>
          {!last && !claims.length && (
            <button
              className="addGift"
              onClick={() => {
                setPlan(round.plan);
                configure(!setup);
              }}
            >
              {setup ? "Cancelar" : "Configurar jogada e brindes"}
            </button>
          )}
          {!last && setup && (
            <article>
              <h3>Jogada {reports.length + 1}</h3>
              {!plan && (
                <select
                  aria-label="Regra de vitória"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as Rule)}
                >
                  {available(f).map((r) => (
                    <option key={r} value={r}>
                      {rules[r]}
                    </option>
                  ))}
                </select>
              )}
              <PrizeEditor format={f} plan={plan} change={setPlan} />
              <Button
                disabled={!!planError(plan, f)}
                onClick={() => {
                  const rule = plan ? "full" : mode;
                  update({
                    ...round,
                    format: { ...f, rule },
                    full: rule === "full",
                    plan,
                  });
                  configure(false);
                }}
              >
                Salvar jogada
              </Button>
            </article>
          )}
          {!setup && <PrizeBoard round={round} number={reports.length + 1} />}
          <section className="hero">
            <small>● &nbsp; {rules[f.rule].toUpperCase()}</small>
            <div className="row">
              <div>
                <h2>
                  {draws.length} de {f.balls} bolas
                </h2>
                <div>
                  {last ? "Última sorteada" : "Aguardando a primeira bola"}
                </div>
              </div>
              <strong className="orb" key={last}>
                {last ? label(last) : "–"}
              </strong>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!setup && n >= 1 && n <= f.balls && !duplicate) {
                  update({ ...round, draws: [...draws, n] });
                  setBall("");
                }
              }}
            >
              <input
                aria-label="Bola sorteada"
                inputMode="numeric"
                placeholder={"Número de 1 a " + f.balls}
                value={ball}
                maxLength={String(f.balls).length}
                onChange={(e) => setBall(e.target.value.replace(/\D/g, ""))}
              />
              <Button disabled={setup || duplicate || n < 1 || n > f.balls}>
                <Plus />
                Registrar
              </Button>
            </form>
            {ball && (duplicate || n < 1 || n > f.balls) && (
              <div role="alert">
                {duplicate
                  ? "Essa bola já saiu."
                  : "Use um número de 1 a " + f.balls + "."}
              </div>
            )}
            <div className="history">
              {draws
                .slice(-6)
                .reverse()
                .map((v) => (
                  <b key={v}>{label(v)}</b>
                ))}
            </div>
            <div className="row">
              <details>
                <summary>Histórico</summary>
                {draws.map(label).join(" · ") || "Nenhuma bola"}
              </details>
              <button
                disabled={!canUndo}
                onClick={() => update({ ...round, draws: draws.slice(0, -1) })}
              >
                <Undo2 size={15} />
                Desfazer
              </button>
            </div>
            {last && !canUndo && (
              <div className="frozen">Última bola vinculada a um pedido.</div>
            )}
          </section>
          <article>
            <h3>
              <ClipboardCheck size={18} />
              Conferir pedidos <em>{pending.length}</em>
            </h3>
            {pending.length === 0 && <p>Nenhum pedido pendente.</p>}
            {pending.map((c) => (
              <button key={c.name} className="person" onClick={() => select(c)}>
                <b>{c.name}</b>
                <span className="claimName">
                  {prizeName(c) ?? "Pedido"} · {c.at} bolas
                </span>
                <strong>Conferir</strong>
                <ChevronRight size={16} />
              </button>
            ))}
          </article>
          <article>
            <h3>
              <Trophy size={18} />
              Jogadores · {results.length}
            </h3>
            <p>Progresso pelo sorteio, mesmo sem marcação.</p>
            {results.map(({ player, left, hits }) => (
              <button
                className="person"
                key={player.name}
                onClick={() => select(player)}
              >
                <b>{player.name}</b>
                <span>
                  <meter min="0" max={f.count} value={hits.length} />
                  {hits.length}/{f.count}
                </span>
                <strong className={!left ? "ok" : ""}>
                  {winners.some(
                    (c) =>
                      c.name === player.name && (!round.plan || c.prize === 0),
                  )
                    ? "Venceu"
                    : left === 1
                      ? "Falta 1"
                      : left
                        ? "Faltam " + left
                        : "Pode ganhar"}
                </strong>
                <ChevronRight size={16} />
              </button>
            ))}
          </article>
          {claims.length > pending.length && (
            <article>
              <h3>Resultados da rodada</h3>
              {claims
                .filter((c) => c.status !== "Em análise")
                .map((c, i) => (
                  <button key={i} className="person" onClick={() => select(c)}>
                    <b>{c.name}</b>
                    <span className="claimName">
                      {prizeName(c)} {c.at} bolas
                    </span>
                    <strong
                      className={c.status === "Confirmado" ? "ok" : "bad"}
                    >
                      {c.status}
                    </strong>
                    <ChevronRight size={16} />
                  </button>
                ))}
            </article>
          )}
          {last && (
            <>
              <Button
                className="finish"
                disabled={!!pending.length}
                onClick={() => {
                  showPreview(summarize(round, me, reports.length + 1));
                  window.scrollTo(0, 0);
                }}
              >
                Finalizar rodada
              </Button>
              {!!pending.length && (
                <p>Confira os pedidos pendentes antes de finalizar.</p>
              )}
            </>
          )}
        </>
      )}
      {round.closed && (
        <>
          <button className="newRound" onClick={() => configure(!setup)}>
            {setup ? "Cancelar" : "Nova rodada"}
          </button>
          {setup && (
            <article>
              <h3>Iniciar outra rodada</h3>
              <p>
                A nova rodada começa sem marcas. As cartelas e os relatórios
                salvos serão mantidos.
              </p>
              {!plan && (
                <select
                  aria-label="Regra de vitória"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as Rule)}
                >
                  {available(f).map((r) => (
                    <option key={r} value={r}>
                      {rules[r]}
                    </option>
                  ))}
                </select>
              )}
              <PrizeEditor format={f} plan={plan} change={setPlan} />
              <Button
                disabled={!!planError(plan, f)}
                onClick={() => {
                  reset(false, plan ? "full" : mode, plan);
                  configure(false);
                  setBall("");
                }}
              >
                Iniciar do zero
              </Button>
              {demo && (
                <button
                  className="newRound"
                  onClick={() => {
                    reset(true, "line");
                    configure(false);
                    setMode("line");
                    setPlan(undefined);
                    setBall("");
                  }}
                >
                  Repor simulação de linha
                </button>
              )}
            </article>
          )}
        </>
      )}
    </div>
  );
}
