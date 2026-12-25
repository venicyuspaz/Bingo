import { deal } from "./cards";
import { Requests, Lobby, SharedPhone } from "./AdmissionPanel";
import { lookup, approved, saveTicket, type Admission } from "./admission";
import { Home } from "./Home";
import { switchPlayer } from "./groups";
import {
  shape,
  rules,
  grid,
  sameCardFormat,
  example as sampleCard,
} from "./format";
import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
  Users,
  Star,
  Undo2,
  RotateCcw,
  X,
  Trophy,
  House,
  Check,
} from "lucide-react";
import { Button } from "./ui/button";

import { Organizer } from "./Organizer";
import { PrizeBoard } from "./PrizePanel";
import { openPrizes, prizeProgress } from "./prizes";
import { ReportView } from "./ReportView";
import { claim, start, formatOf, type Round, type Player } from "./round";
import { progress, toggle } from "./game";
import "@fontsource-variable/manrope/index.css";
import "./style.css";

import { GroupPanel } from "./GroupPanel";
import { read, codePattern, type Game } from "./groups";
type Panel = "create" | "join" | "info" | "reset" | "prize" | null;
function invitation() {
  const id = location.hash.slice(1).split(/[~&]/)[0].toUpperCase();
  return codePattern.test(id) ? id : "";
}
const session = history.state?.bingo;
const initial =
  !invitation() &&
  session?.code &&
  (session.host || approved(session.ticket)) &&
  codePattern.test(session.code) &&
  localStorage.getItem("bingo:" + session.code)
    ? session.code
    : "";
function App() {
  const [ticket, setTicket] = useState<Admission | null>(() =>
    !initial && !invitation() && session?.ticket
      ? lookup(session.ticket)
      : null,
  );
  const [code, setCode] = useState<string>(initial);
  const [game, setLocal] = useState<Game>(() => {
    const g = read(initial);
    return initial && session.player ? switchPlayer(g, session.player) : g;
  });
  const [host, setHost] = useState(!!(initial && session.host && game.owner));
  function setGame(next: Game) {
    if (code) localStorage.setItem("bingo:" + code, JSON.stringify(next));
    setLocal(next);
  }
  const [invite, setInvite] = useState(invitation);
  const [panel, setPanel] = useState<Panel>(invite ? "join" : null);
  useEffect(() => {
    function follow() {
      const id = invitation();
      if (id) {
        setInvite(id);
        setPanel("join");
      }
    }
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const { card, marks, round } = game;
  const f = formatOf(round);
  const { headers: letters, center } = shape(f);
  const me = { name: game.name, card, marks };
  const mine = round.claims.filter((c) => c.name === me.name).at(-1);
  const active = openPrizes(round);
  const open = active
    .map((p) => ({ ...p, ...prizeProgress(round, me, p.rule) }))
    .filter((p) => !p.reason);
  const done = !!round.plan && !active.length;
  useEffect(() => {
    if (round.closed || round.preparing || (panel === "prize" && done))
      setPanel((current) =>
        current === "prize" || current === "reset" ? null : current,
      );
  }, [round.closed, round.preparing, done, panel]);
  const waiting = !!round.plan && !done && !open.length;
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
    if (!code) return;
    function sync(event: StorageEvent) {
      if (event.key !== "bingo:" + code || !event.newValue) return;
      const latest = read(code);
      setLocal(host ? latest : switchPlayer(latest, game.name));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [code, host, game.name]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
    if (!panel && invite) {
      setInvite("");
      history.replaceState(null, "", location.pathname);
    }
  }, [panel]);
  function enter(
    id: string,
    next: Game,
    created: boolean,
    accepted?: Admission,
  ) {
    if (!created && !approved(accepted)) return;
    setTicket(null);
    const fresh = !localStorage.getItem("bingo:" + id);
    if (created) localStorage.setItem("bingo:" + id, JSON.stringify(next));
    history.replaceState(
      {
        bingo: {
          code: id,
          host: created,
          ticket: accepted,
          player: created ? null : next.name,
        },
      },
      "",
      location.pathname,
    );
    setInvite("");
    setLocal(next);
    setHost(created);
    setCode(id);
    setPanel(created && fresh ? "info" : null);
    window.scrollTo(0, 0);
  }
  function wait(t: Admission) {
    history.replaceState(
      { bingo: { ticket: t, code: t.code, player: t.name } },
      "",
      location.pathname,
    );
    setCode("");
    setHost(false);
    setInvite("");
    setPanel(null);
    setTicket(t);
  }
  useEffect(() => {
    if (!ticket || ticket.status !== "pending") return;
    const current = ticket;
    function syncEntry() {
      const next = lookup(current);
      if (next?.status === "approved") {
        enter(next.code, switchPlayer(read(next.code), next.name), false, next);
      } else if (next?.status === "declined") setTicket(next);
    }
    window.addEventListener("storage", syncEntry);
    window.addEventListener("pageshow", syncEntry);
    syncEntry();
    return () => {
      window.removeEventListener("storage", syncEntry);
      window.removeEventListener("pageshow", syncEntry);
    };
  }, [ticket]);
  function home() {
    if (ticket && lookup(ticket)?.status === "pending")
      saveTicket({ ...ticket, status: "cancelled" });
    setTicket(null);
    history.replaceState(null, "", location.pathname);
    setPanel(null);
    setCode("");
    setHost(false);
    setInvite("");
    window.scrollTo(0, 0);
  }
  function mark(n: number) {
    setGame({ ...game, marks: toggle(marks, n) });
  }

  return (
    <main>
      {ticket ? (
        <Lobby ticket={ticket} exit={home} />
      ) : !code ? (
        <Home choose={setPanel} />
      ) : (
        <>
          <header>
            <h1>
              <img src="./192.png" alt="" />
              Bingo
            </h1>
            <button className="groupButton" onClick={home}>
              <House size={17} />
              Início
            </button>
          </header>
          {game.groupName && (
            <h2 className="mt-4 wrap-anywhere">{game.groupName}</h2>
          )}
          <div className="gameTitle">
            <b>
              {host
                ? "Administrador · " + game.owner
                : "Jogador · " + game.name}
            </b>
            {host ? (
              <button onClick={() => setPanel("info")}>
                <Users size={16} />
                Convidar · {code}
              </button>
            ) : (
              <span>Grupo {code}</span>
            )}
          </div>
          {!host && (
            <SharedPhone
              key={code}
              code={code}
              current={game.name}
              select={(t) =>
                enter(code, switchPlayer(read(code), t.name), false, t)
              }
            />
          )}
          {host ? (
            <>
              <Requests key={"entry" + code} code={code} save={setGame} />
              <Organizer
                groupName={game.groupName}
                key={code}
                round={round}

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
                reset={(format, plan) => {
                  const changed = !sameCardFormat(f, format);
                  const issued = new Set<string>();
                  const resetCard = <T extends Player>(player: T) => ({
                    ...player,
                    ...(changed || round.preparing
                      ? {
                          card: player.name
                            ? deal(format, issued)
                            : sampleCard(format),
                          example: !player.name,
                        }
                      : {}),
                    marks: [],
                  });
                  setGame({
                    ...resetCard(game),
                    round: {
                      ...start(false, format.rule === "full"),
                      format,
                      plan,
                      players: round.players.map(resetCard),
                    },
                  });
                  window.scrollTo(0, 0);
                }}
              />
            </>
          ) : round.preparing ? (
            <article className="lobby">
              <Trophy className="mx-auto" />
              <h2>Preparando a jogada</h2>
              <p>
                Você já entrou. Assim que o administrador definir as regras, sua
                cartela aparecerá aqui.
              </p>
            </article>
          ) : round.closed && game.reports?.length ? (
            <>
              <ReportView report={game.reports[0]} />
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
                  <h3>Cartela de {game.name}</h3>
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
                onClick={() =>
                  round.plan ? setPanel("prize") : requestPrize()
                }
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
                      ? "Aguardando a conferência do administrador."
                      : "Bingo confirmado pelo organizador."}
                </p>
              )}
              <p>Toque no número sorteado. Toque de novo para desmarcar.</p>
              <footer>
                <button disabled={!!blocked} onClick={() => setPanel("reset")}>
                  <RotateCcw size={16} />
                  Limpar
                </button>
              </footer>
            </>
          )}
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
        {(panel === "join" ||
          panel === "create" ||
          (panel === "info" && host)) && (
          <GroupPanel
            groupName={game.groupName}
            wait={wait}

            key={code + ":" + invite}
            code={code}
            owner={game.owner || ""}
            invite={invite}
            enter={enter}
            mode={panel}
            close={() => setPanel(null)}
          />
        )}
      </dialog>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
