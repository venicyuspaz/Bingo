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
import { ReportView } from "./ReportView";
import { claim, start, type Round } from "./round";
import { demo, letters, progress, toggle } from "./game";
import "@fontsource-variable/manrope/index.css";
import "./style.css";

import { GroupPanel } from "./GroupPanel";
import { read, codePattern, type Game } from "./groups";
type Panel = "group" | "card" | "reset" | null;
function invitation() {
  const id = location.hash.slice(1).toUpperCase();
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
  const me = { name: game.name, card, marks };
  const mine = round.claims.filter((c) => c.name === me.name).at(-1);
  const locked =
    (!!round.draws.length && (!!code || !round.players.length)) || !!mine;
  const blocked = mine && mine.status !== "Recusado";
  const update = (round: Round) => setGame({ ...game, round });
  const { left, completed, percent } = progress(card, marks);
  useEffect(() => {
    localStorage.setItem("bingo:" + code, JSON.stringify(game));
    localStorage.setItem("bingo:last", code);
  }, [code, game]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
    if (!panel && invite) {
      setInvite("");
      history.replaceState(null, "", location.pathname + location.search);
    }
  }, [panel]);
  function enter(id: string, next: Game, created: boolean) {
    history.replaceState(null, "", location.pathname + location.search);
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
          reset={(sample, full) => {
            setGame({
              ...game,
              round: code
                ? {
                    ...start(false, full),
                    players: round.players.map((p) => ({ ...p, marks: [] })),
                  }
                : start(sample, full),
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
              {percent === 100
                ? "Cartela cheia!"
                : round.full
                  ? "Faltam " + (24 - marks.length) + " números"
                  : completed
                    ? "Bingo!"
                    : left === 1
                      ? "Falta só 1!"
                      : "Faltam " + left + " números"}
            </h2>
            <div>
              {round.full
                ? "Objetivo • Cartela cheia"
                : completed
                  ? completed + " linha(s) • Confira com o organizador"
                  : "Para completar a primeira linha"}
            </div>
            <div className="balls" aria-hidden="true">
              <i>23</i>
              <i>7</i>
              <i>54</i>
            </div>
          </section>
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
              <div className="board">
                {letters.map((l) => (
                  <b key={l}>{l}</b>
                ))}
                {card.map((n) =>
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
                  ) : (
                    <span key={0} aria-label="Livre">
                      <Star fill="currentColor" />
                    </span>
                  ),
                )}
              </div>
            </div>
            <div className="row bottom">
              <strong>{marks.length} de 24 marcados</strong>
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
            disabled={!!blocked || !marks.length}
            onClick={() => {
              update({
                ...round,
                claims: [...round.claims, claim(me, round.draws)],
              });
            }}
          >
            <Trophy />
            {mine?.status === "Confirmado"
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
        {panel === "card" && (
          <CardEditor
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
