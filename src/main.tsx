import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
  Camera,
  Users,
  Star,
  Undo2,
  RotateCcw,
  Copy,
  X,
  Trophy,
  ChevronDown,
  Check,
} from "lucide-react";
import { Button } from "./ui/button";
import { CardEditor } from "./CardEditor";
import { demo, letters, progress, toggle } from "./game";
import "@fontsource-variable/manrope/index.css";
import "./style.css";

type Game = { card: number[]; marks: number[]; example: boolean };
type Panel = "group" | "card" | "reset" | null;
const codePattern = /^[A-Z0-9]{6}$/;
const invite = location.hash.slice(1).toUpperCase();
const initial = codePattern.test(invite)
  ? invite
  : localStorage.getItem("bingo:last") || "";
function read(code: string): Game {
  const saved = localStorage.getItem("bingo:" + code);
  return saved
    ? JSON.parse(saved)
    : {
        card: demo,
        marks: code ? [] : [3, 17, 52, 7, 48, 41, 71],
        example: true,
      };
}

function App() {
  const [code, setCode] = useState(initial);
  const [game, setGame] = useState(() => read(initial));
  const [panel, setPanel] = useState<Panel>(
    invite === initial && initial && game.example ? "card" : null,
  );
  const [input, setInput] = useState("");
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const { card, marks, example } = game;
  const { left, completed, percent } = progress(card, marks);
  useEffect(() => {
    localStorage.setItem("bingo:" + code, JSON.stringify(game));
    localStorage.setItem("bingo:last", code);
  }, [code, game]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
    setCopied(false);
  }, [panel]);
  function enter(id: string) {
    const next = read(id);
    history.replaceState(null, "", location.pathname + (id ? "#" + id : ""));
    setGame(next);
    setCode(id);
    setInput("");
    setPanel(null);
  }
  function mark(n: number) {
    setGame({ ...game, marks: toggle(marks, n) });
  }
  const link = location.origin + location.pathname + "#" + code;
  return (
    <main>
      <header>
        <h1>
          <img src="./192.png" alt="" />
          Bingo
        </h1>
        <button className="groupButton" onClick={() => setPanel("group")}>
          <Users size={17} />
          {code || "Grupos"}
          <ChevronDown size={15} />
        </button>
      </header>
      <section className="hero">
        <small>● &nbsp; SORTEIO MANUAL</small>
        <h2 aria-live="polite" key={marks.length}>
          {percent === 100
            ? "Cartela cheia!"
            : completed
              ? "Bingo!"
              : left === 1
                ? "Falta só 1!"
                : "Faltam " + left + " números"}
        </h2>
        <div>
          {completed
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
          <button onClick={() => setPanel("card")}>
            <Camera size={18} /> {example ? "Usar foto" : "Trocar"}
          </button>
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
            disabled={!marks.length}
            onClick={() => mark(marks[marks.length - 1])}
          >
            <Undo2 size={16} />
            Desfazer marca
          </button>
        </div>
      </article>
      <p>Toque no número sorteado. Toque de novo para desmarcar.</p>
      <footer>
        <button onClick={() => setPanel("group")}>
          <Users size={18} />
          {code ? "Convidar" : "Criar ou entrar"}
        </button>
        <button onClick={() => setPanel("reset")}>
          <RotateCcw size={16} />
          Limpar
        </button>
      </footer>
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
              setGame({ card, marks: [], example: false });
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
          <>
            <h2>{code ? "Grupo " + code : "Grupos"}</h2>
            <p>
              O código identifica a rodada presencial. Cada pessoa marca no
              próprio aparelho, sem sincronização. Qualquer código válido abre
              uma rodada local.
            </p>
            {code && (
              <>
                <input
                  aria-label="Link de convite"
                  readOnly
                  value={link}
                  onFocus={(e) => e.target.select()}
                />
                <Button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      setCopied(true);
                    } catch {
                      alert("Selecione e copie o link acima.");
                    }
                  }}
                >
                  <Copy />
                  {copied ? "Link copiado" : "Copiar convite"}
                </Button>
              </>
            )}
            <Button
              onClick={() =>
                enter(crypto.randomUUID().slice(0, 6).toUpperCase())
              }
            >
              Criar novo grupo
            </Button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (codePattern.test(input)) enter(input);
              }}
            >
              <input
                aria-label="Código do grupo"
                placeholder="Código de 6 caracteres"
                value={input}
                maxLength={6}
                onChange={(e) => setInput(e.target.value.trim().toUpperCase())}
              />
              <Button disabled={!codePattern.test(input)}>Entrar</Button>
            </form>
            {code && (
              <button onClick={() => enter("")}>Voltar à demonstração</button>
            )}
          </>
        )}
      </dialog>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
