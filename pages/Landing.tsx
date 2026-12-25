import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Gift,
  RotateCcw,
  Star,
  Ticket,
  Trophy,
  UsersRound,
  Wifi,
} from "lucide-react";
import { demo, progress, toggle } from "../src/game";
import "./landing.css";

declare global {
  interface Window { bingoServer?: string }
}
const destination = window.bingoServer;
const server = destination && /^https:\/\/[a-z0-9.-]+\/?$/i.test(destination)
  ? new URL("/", destination).href
  : null;

const steps = [
  [
    UsersRound,
    "Crie o grupo",
    "Escolha a gaiola, o formato da cartela e os brindes de cada jogada.",
  ],
  [
    Ticket,
    "Convide a turma",
    "Compartilhe o link e aceite cada participante. Quem divide o celular pode alternar entre cartelas.",
  ],
  [
    Gift,
    "Sorteie e confira",
    "Registre as bolas que saem da gaiola. Quando alguém gritar bingo, confira a cartela e confirme o prêmio.",
  ],
] as const;
const questions = [
  [
    "Preciso instalar alguma coisa?",
    "Não. Abra o convite no navegador usando o 5G ou Wi-Fi. O PC que hospeda o jogo precisa estar ligado durante a partida.",
  ],
  [
    "Posso jogar com meus filhos no mesmo celular?",
    "Sim. Toque em Adicionar jogador e informe um nome diferente para cada pessoa. Depois da aprovação, deslize para trocar de cartela.",
  ],
  [
    "Quais são os formatos de bingo?",
    "Escolha 60, 75, 80 ou 90 bolas, ou personalize a gaiola e a cartela. As regras podem mudar em cada jogada.",
  ],
  [
    "Como funciona a conferência?",
    "O organizador vê quais marcas correspondem às bolas sorteadas até o pedido. Depois de conferir os vencedores, pode salvar e compartilhar o relatório da jogada.",
  ],
] as const;
const diagonal = demo.filter((n, i) => n && i % 6 === 0);
const initialMarks = diagonal.slice(0, -1);
function Sample() {
  const [marks, setMarks] = useState(initialMarks);
  const won = progress(demo, marks).completed > 0;
  const target = diagonal.find((n) => !marks.includes(n));
  return (
    <div className="sampleScene">
      <div className="sampleOrbit" aria-hidden="true" />
      <div className="samplePaper">
        <div
          className="sampleGrid"
          role="group"
          aria-label="Cartela de demonstração"
        >
          {"BINGO".split("").map((l) => (
            <strong key={l}>{l}</strong>
          ))}
          {demo.map((n) =>
            n ? (
              <button
                type="button"
                key={n}
                aria-pressed={marks.includes(n)}
                className={n === target && !won ? "nextBall" : ""}
                onClick={() => setMarks(toggle(marks, n))}
              >
                {n}
                {marks.includes(n) && <Check size={11} />}
              </button>
            ) : (
              <span key="free" aria-label="Centro livre">
                <Star fill="currentColor" />
              </span>
            ),
          )}
        </div>
      </div>
      <div aria-hidden="true" className="sampleDecor">
        <div className="lotteryBall rose">14</div>
        <div className="lotteryBall mint">36</div>
        <div className="lotteryBall yellow">62</div>
        <Star fill="currentColor" />
        <Star fill="currentColor" />
      </div>
      <div className="sampleTip" aria-live="polite">
        {won ? (
          <>
            <Trophy size={19} />
            Bingo!{" "}
            <button onClick={() => setMarks(initialMarks)}>
              <RotateCcw size={15} /> Repetir
            </button>
          </>
        ) : (
          <>
            Toque no {target} para{" "}
            {marks.length >= 3 && initialMarks.every((n) => marks.includes(n))
              ? "fechar a diagonal"
              : "marcar"}
          </>
        )}
      </div>
    </div>
  );
}

export function Landing() {
  const root = "./";
  const join = server ? server + "?acao=entrar" : "#disponibilidade",
    create = server ? server + "?acao=criar" : "#disponibilidade";
  return (
    <div className="landing">
      <header>
        <a className="landingBrand" href={root}>
          <img width="42" height="42" src={root + "192.png"} alt="" />
          Bingo
        </a>
        <nav aria-label="Apresentação">
          <a href="#como-jogar">Como jogar</a>
          <a href="#duvidas">Dúvidas</a>
        </nav>
        <a className="landingLogin" href={join}>
          Entrar no grupo <ArrowRight size={17} />
        </a>
      </header>
      <main>
        <section className="landingHero">
          <div>
            <div className="landingEyebrow">
              <Wifi size={17} />
              Jogue pelo 5G ou Wi-Fi
            </div>
            <h1>
              Bingo na mesa.
              <br />
              <span>Cartela no celular.</span>
            </h1>
            <p>
              Gire a gaiola de sempre e chame os números. Cada pessoa marca a
              própria cartela e você confere os ganhadores na hora.
            </p>
            <div className="landingActions">
              <a href={create}>
                Criar grupo <ArrowRight size={19} />
              </a>
              <a href={join}>
                <Ticket size={19} />
                Entrar com código
              </a>
            </div>
            <p className="availability" id="disponibilidade">
              {server ? "Durante os testes, as partidas dependem do PC ligado." : "Partidas temporariamente indisponíveis."}{" "}
              <a href="./demo.html">Testar a demonstração local</a>
            </p>
          </div>
          <Sample />
        </section>
        <section id="como-jogar">
          <h2>Como jogar</h2>
          <div className="landingSteps">
            {steps.map(([Icon, title, body], i) => (
              <div key={title}>
                <div>
                  <Icon size={24} />
                </div>
                <h3>
                  {i + 1}. {title}
                </h3>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </section>
        <section id="duvidas">
          <h2>Dúvidas frequentes</h2>
          <div>
            {questions.map(([title, body]) => (
              <details key={title}>
                <summary>
                  {title}
                  <ChevronDown size={19} />
                </summary>
                <p>{body}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <a className="landingBrand" href={root}>
          <img src={root + "192.png"} width="34" height="34" alt="" />
          Bingo
        </a>
        <a href={create}>
          Criar grupo <ArrowRight size={17} />
        </a>
      </footer>
    </div>
  );
}
