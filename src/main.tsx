import { shape, rules, grid } from "./format";
import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
  Camera,
  Users,
  Star,
  Undo2,
  RotateCcw,
  X,
  Trophy,
  ChevronDown,
  Check,
} from "lucide-react";
import { Button } from "./ui/button";
import { CardEditor } from "./CardEditor";
import { Organizer } from "./Organizer";
import { PrizeBoard } from "./PrizePanel";
import { openPrizes, prizeProgress } from "./prizes";
import { ReportView } from "./ReportView";
import { claim, start, formatOf, type Round } from "./round";
import { progress, toggle } from "./game";
import "@fontsource-variable/manrope/index.css";
import "./style.css";

import { GroupPanel } from "./GroupPanel";
import { read, codePattern, type Game } from "./groups";
type Panel = "group" | "card" | "reset" | "prize" | null;
function invitation() {
  const id = location.hash.slice(1).split("~")[0].toUpperCase();
  return codePattern.test(id) ? id : "";
}
const initial = localStorage.getItem("bingo:last") || "";
function App() {
  const [code, setCode] = useState(initial);
  const [game, setGame] = useState(() => read(initial));
  const [host, setHost] = useState(false);
  const [invite, setInvite] = useState(invitation);
  const [panel, setPanel] = useState<Panel>(invite ? "group" : null);
  useEffect(() => {
    function follow() {
      const id = invitation();
      if (id) {
        setInvite(id);
        setPanel("group");
      }
    }
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const { card, marks, example, round } = game;
  const f = formatOf(round);
  const { headers: letters, center } = shape(f);
  const me = { name: game.name, card, marks };
  const mine = round.claims.filter((c) => c.name === me.name).at(-1);
  const active = openPrizes(round);
  const open = active
    .map((p) => ({ ...p, ...prizeProgress(round, me, p.rule) }))
    .filter((p) => !p.reason);
  const done = !!round.plan && !active.length;
  const waiting = !!round.plan && !done && !open.length;
  const locked =
    (!!round.draws.length && (!!code || !round.players.length)) ||
    round.claims.some((c) => c.name === me.name);
  const blocked =
    mine?.status === "Em análise" ||
    done ||
    (!round.plan && mine?.status === "Confirmado");
  const update = (round: Round) => setGame({ ...game, round });
  function requestPrize(prize?: number) {
    if (round.plan && !open.some((p) => p.id === prize)) return;
    update({
      ...round,
      claims: [...round.claims, claim(me, round.draws, prize)],
    });
    setPanel(null);
  }
  const nearest = [...open].sort((a, b) => a.left - b.left)[0];
  const { left, completed, percent } = nearest ?? progress(card, marks, f);
  useEffect(() => {
    localStorage.setItem("bingo:" + code, JSON.stringify(game));
    localStorage.setItem("bingo:last", code);
  }, [code, game]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
    if (!panel && invite) {
      setInvite("");
      history.replaceState(null, "", location.pathname);
    }
  }, [panel]);
  function enter(id: string, next: Game, created: boolean) {
    history.replaceState(null, "", location.pathname);
    setInvite("");
    setGame(next);
    setHost(false);
    setCode(id);
    setPanel(created ? "group" : null);
  }
  function mark(n: number) {
    setGame({ ...game, marks: toggle(marks, n) });
  }

  return (
    <main>
      <header>
        <h1>
          <img src="./192.png" alt="" />
          Bingo
        </h1>
        <button className="groupButton" onClick={() => setPanel("group")}>
          <Users size={17} />
          {code || "Entrar no grupo"}
          <ChevronDown size={15} />
        </button>
      </header>
      <nav className="roles">
        <button aria-pressed={!host} onClick={() => setHost(false)}>
          Jogador
        </button>
        <button
          aria-label="Organizador"
          aria-pressed={host}
          onClick={() => setHost(true)}
        >
          Organizador{" "}
          {round.claims.some((c) => c.status === "Em análise") && (
            <em>
              {round.claims.filter((c) => c.status === "Em análise").length}
            </em>
          )}
        </button>
      </nav>
      <div className="local">
        {code
          ? game.name
          : round.players.length
            ? "Simulação com jogadores fictícios"
            : "Rodada local"}{" "}
        · Só neste aparelho
      </div>
      {host ? (
        <Organizer
          key={code}
          round={round}
          demo={!code}
          me={me}
          update={update}
          reports={game.reports ?? []}
          finish={(report) =>
            setGame({
              ...game,
              reports: [report, ...(game.reports ?? [])],
              round: { ...round, closed: true },
            })
          }
          reset={(sample, mode, plan) => {
            const full = mode === "full";
            const format = { ...f, rule: mode };
            setGame({
              ...game,
              round: code
                ? {
                    ...start(false, full),
                    format,
                    plan,
                    players: round.players.map((p) => ({ ...p, marks: [] })),
                  }
                : sample
                  ? start(true)
                  : { ...start(false, full), format, plan },
              marks: sample && example ? [3, 17, 52, 7, 48, 41, 71] : [],
            });
            window.scrollTo(0, 0);
          }}
        />
      ) : round.closed && game.reports?.length ? (
        <>
          <ReportView report={game.reports[0]} />
          <button className="newRound" onClick={() => setHost(true)}>
            Abrir painel do organizador
          </button>
        </>
      ) : (
        <>
          <section className="hero">
            <small>● &nbsp; SORTEIO MANUAL</small>
            <h2 aria-live="polite" key={marks.length}>
              {done
                ? "Prêmios definidos"
                : percent === 100
                  ? "Cartela cheia!"
                  : completed
                    ? "Bingo!"
                    : left === 1
                      ? "Falta só 1!"
                      : "Faltam " + left + " números"}
            </h2>
            <div>
              {nearest
                ? rules[nearest.rule]
                : round.full
                  ? "Objetivo • Cartela cheia"
                  : completed
                    ? "Confira com o organizador"
                    : rules[f.rule]}
            </div>
            <div className="balls" aria-hidden="true">
              <i>{Math.min(23, Math.ceil(f.balls / 2))}</i>
              <i>{Math.min(7, Math.ceil(f.balls / 5))}</i>
              <i>{Math.min(54, f.balls)}</i>
            </div>
          </section>
          <PrizeBoard
            round={round}
            player={me}
            number={(game.reports?.length ?? 0) + 1}
          />
          <article>
            <div className="row">
              <h3>{example ? "Cartela de exemplo" : "Minha cartela"}</h3>
              {locked ? (
                <small>Cartela fixada</small>
              ) : (
                <button onClick={() => setPanel("card")}>
                  <Camera size={18} /> {example ? "Usar foto" : "Trocar"}
                </button>
              )}
            </div>
            <div className="play">
              <aside>
                <Trophy size={18} />
                <div
                  role="progressbar"
                  aria-label="Cartela marcada"
                  aria-valuenow={percent}
                  className="track"
                >
                  <div style={{ height: percent + "%" }} />
                </div>
                <strong>{percent}%</strong>
              </aside>
              <div
                className={f.cols > 5 ? "board compact" : "board"}
                style={grid(f)}
              >
                {letters.map((l) => (
                  <b key={l}>{l}</b>
                ))}
                {card.map((n, i) =>
                  n ? (
                    <button
                      key={n}
                      disabled={!!blocked}
                      aria-pressed={marks.includes(n)}
                      onClick={() => mark(n)}
                    >
                      {n}
                      {marks.includes(n) && <Check size={12} />}
                    </button>
                  ) : i !== center ? (
                    <span key={"space" + i} className="blank" aria-hidden />
                  ) : (
                    <span key={0} aria-label="Livre">
                      <Star fill="currentColor" />
                    </span>
                  ),
                )}
              </div>
            </div>
            <div className="row bottom">
              <strong>
                {marks.length} de {f.count} marcados
              </strong>
              <button
                disabled={!marks.length || !!blocked}
                onClick={() => mark(marks[marks.length - 1])}
              >
                <Undo2 size={16} />
                Desfazer marca
              </button>
            </div>
          </article>
          <Button
            className="shout"
            disabled={!!blocked || waiting || !marks.length}
            onClick={() => (round.plan ? setPanel("prize") : requestPrize())}
          >
            <Trophy />
            {waiting
              ? "Sem brinde disponível para você"
              : done
                ? "Prêmios definidos"
                : !round.plan && mine?.status === "Confirmado"
                  ? "Vitória confirmada!"
                  : blocked
                    ? "Aguardando conferência"
                    : "Gritar bingo!"}
          </Button>
          {mine && (
            <p role="status">
              {mine.status === "Recusado"
                ? "Pedido recusado. Confira as marcas e tente de novo."
                : mine.status === "Em análise"
                  ? "Abra Organizador para conferir o pedido enviado."
                  : "Bingo confirmado pelo organizador."}
            </p>
          )}
          <p>Toque no número sorteado. Toque de novo para desmarcar.</p>
          <footer>
            <button onClick={() => setPanel("group")}>
              <Users size={18} />
              {code ? "Convidar" : "Criar ou entrar"}
            </button>
            <button disabled={!!blocked} onClick={() => setPanel("reset")}>
              <RotateCcw size={16} />
              Limpar
            </button>
          </footer>
        </>
      )}
      <dialog ref={dialog} onCancel={() => setPanel(null)}>
        <button
          className="close"
          aria-label="Fechar"
          onClick={() => setPanel(null)}
        >
          <X />
        </button>
        {panel === "prize" && (
          <>
            <h2>Qual brinde?</h2>
            <p>Escolha o objetivo que completou para a conferência.</p>
            {open.map((p) => {
              const { left } = p;
              return (
                <button
                  key={p.id}
                  className="prizePick"
                  disabled={!!left}
                  onClick={() => requestPrize(p.id)}
                >
                  {p.name}
                  <span>
                    {rules[p.rule]} · {left ? "Faltam " + left : "Completo"}
                  </span>
                </button>
              );
            })}
          </>
        )}
        {panel === "card" && (
          <CardEditor
            format={f}
            save={(card) => {
              setGame({ ...game, card, marks: [], example: false });
              setPanel(null);
            }}
          />
        )}
        {panel === "reset" && (
          <>
            <h2>Limpar marcações?</h2>
            <p>Os números da cartela serão mantidos.</p>
            <Button
              onClick={() => {
                setGame({ ...game, marks: [] });
                setPanel(null);
              }}
            >
              Limpar marcações
            </Button>
          </>
        )}
        {panel === "group" && (
          <GroupPanel
            currentPlan={round.plan}
            current={f}
            key={code + ":" + invite}
            code={code}
            owner={game.owner || ""}
            invite={invite}
            enter={enter}
            leave={() => enter("", read(""), false)}
          />
        )}
      </dialog>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
