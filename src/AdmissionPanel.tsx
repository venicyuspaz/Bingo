import { Check, Hourglass, UserPlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import {
  type Admission,
  lookup,
  pendingEntries,
  saveTicket,
} from "./admission";
import { read, switchPlayer, type Game } from "./groups";
import "./admission.css";

export function Requests({
  code,
  save,
}: {
  code: string;
  save: (game: Game) => void;
}) {
  const [entries, setEntries] = useState(() => pendingEntries(code));
  const [notice, setNotice] = useState("");
  useEffect(() => {
    function refresh() {
      setEntries(pendingEntries(code));
    }
    window.addEventListener("storage", refresh);
    refresh();
    return () => window.removeEventListener("storage", refresh);
  }, [code]);
  function decide(t: Admission, allow: boolean) {
    if (lookup(t)?.status === "pending") {
      if (allow) save(switchPlayer(read(code), t.name));
      saveTicket({ ...t, status: allow ? "approved" : "declined" });
      setNotice(
        allow
          ? t.name + " entrou no grupo."
          : "Pedido de " + t.name + " recusado.",
      );
    }
    setEntries(pendingEntries(code));
  }
  return (
    <section className="entries" aria-live="polite">
      {entries.length > 0 && (
        <article>
          <h3>
            <UserPlus size={19} />
            Pedidos de entrada · {entries.length}
          </h3>
          {entries.map((t) => (
            <div className="entry" key={t.id}>
              <b>{t.name}</b>
              <button onClick={() => decide(t, false)}>
                <X size={16} />
                Recusar
              </button>
              <button onClick={() => decide(t, true)}>
                <Check size={16} />
                Aprovar
              </button>
            </div>
          ))}
        </article>
      )}
      {notice && <p>{notice}</p>}
    </section>
  );
}
export function Lobby({
  ticket,
  exit,
}: {
  ticket: Admission;
  exit: () => void;
}) {
  const pending = ticket.status === "pending";
  return (
    <article className="lobby">
      {read(ticket.code).groupName && <h3>{read(ticket.code).groupName}</h3>}
      <div className="startIcon">{pending ? <Hourglass /> : <X />}</div>
      <p>
        Grupo {ticket.code} · {ticket.name}
      </p>
      <h2 role="status">
        {pending ? "Aguardando aprovação" : "Entrada recusada"}
      </h2>
      <p>
        {pending
          ? "Sua cartela abrirá automaticamente quando o administrador aprovar sua entrada."
          : "O administrador recusou seu pedido. Confira o grupo com ele antes de tentar de novo."}
      </p>
      <Button onClick={exit}>
        {pending ? "Cancelar pedido" : "Voltar ao início"}
      </Button>
    </article>
  );
}
