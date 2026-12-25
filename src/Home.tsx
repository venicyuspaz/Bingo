import { ChevronRight, Ticket, UsersRound } from "lucide-react";
import "./home.css";

export function Home({
  choose,
}: {
  choose: (mode: "join" | "create") => void;
}) {
  return (
    <section className="welcome">
      <div className="welcomeTitle">
        <div className="lottery" aria-hidden="true">
          <div className="lotteryBall mint">23</div>
          <div className="lotteryBall yellow">7</div>
          <div className="lotteryBall rose">54</div>
        </div>
        <h1>Bingo</h1>
        <p>Como você quer participar?</p>
      </div>
      <button
        className="startCard joinCard"
        aria-label="Entrar como jogador"
        onClick={() => choose("join")}
      >
        <span className="startIcon">
          <Ticket size={28} />
        </span>
        <span>
          <b>Entrar como jogador</b>
          <span>Use o código do grupo e seu nome.</span>
        </span>
        <ChevronRight size={21} />
      </button>
      <button
        className="startCard"
        aria-label="Criar grupo"
        onClick={() => choose("create")}
      >
        <span className="startIcon">
          <UsersRound size={27} />
        </span>
        <span>
          <b>Criar grupo</b>
          <span>Defina as regras, os brindes e conduza o sorteio.</span>
        </span>
        <ChevronRight size={21} />
      </button>
    </section>
  );
}
