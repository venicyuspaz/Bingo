import { Check, Hourglass, UserPlus, X, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import {
  type Admission,
  lookup,
  entriesFor,
  deviceId,
  requestEntry,
  saveTicket,
} from "./admission";
import { read, switchPlayer, type Game } from "./groups";
import "./admission.css";

function useEntries(code: string) {
  const [all, setAll] = useState(() => entriesFor(code));
  function refresh() {
    setAll(entriesFor(code));
  }
  useEffect(() => {
    window.addEventListener("storage", refresh);
    refresh();
    return () => window.removeEventListener("storage", refresh);
  }, [code]);
  return { all, refresh };
}

function uniqueApproved(all: Admission[]) {
  const players = new Map<string, Admission>();
  for (const t of all)
    if (t.status === "approved")
      players.set(t.name.toLocaleLowerCase("pt-BR"), t);
  return [...players.values()];
}

export function SharedPhone({
  code,
  current,
  select,
}: {
  code: string;
  current: string;
  select: (ticket: Admission) => void;
}) {
  const { all, refresh } = useEntries(code);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [device] = useState(() => deviceId(code));
  useEffect(() => {
    // Only link an older approval when that player is active on this browser.
    const ticket: Admission | undefined = history.state?.bingo?.ticket;
    const active = ticket?.code === code ? lookup(ticket) : null;
    if (active?.status === "approved" && !active.device) {
      saveTicket({ ...active, device });
      refresh();
    }
  }, [code, current, device]);
  const here = all.filter((t) => t.device === device);
  const players = uniqueApproved(here);
  const requests = here.filter(
    (t) => t.sharedWith && (t.status === "pending" || t.status === "declined"),
  );
  return (
    <section className="phonePlayers" aria-label="Jogadores neste celular">
      <div className="row">
        <b>
          <Smartphone size={16} />
          Neste celular
        </b>
        <button
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            setError("");
          }}
        >
          <UserPlus size={16} />
          {open ? "Fechar" : "Adicionar jogador"}
        </button>
      </div>
      {players.length > 1 && (
        <div className="phoneCards">
          {players.map((t) => {
            const active =
              t.name.toLocaleLowerCase("pt-BR") ===
              current.toLocaleLowerCase("pt-BR");
            return (
              <button
                key={t.id}
                aria-label={"Cartela de " + t.name}
                aria-pressed={active}
                onClick={() => select(t)}
              >
                {active && <Check size={15} />}
                {t.name}
              </button>
            );
          })}
        </div>
      )}
      {open && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            try {
              requestEntry(code, name, current);
              setName("");
              setOpen(false);
              refresh();
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          <label>
            Nome do novo jogador
            <input
              autoFocus
              required
              maxLength={24}
              value={name}
              placeholder="Nome ou apelido"
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
            />
          </label>
          <p>
            O administrador precisa aprovar cada pessoa antes de liberar a
            cartela.
          </p>
          {error && <p role="alert">{error}</p>}
          <Button disabled={!name.trim()}>Pedir aprovação</Button>
        </form>
      )}
      <div aria-live="polite">
        {requests.map((t) => (
          <div className="phoneStatus" key={t.id}>
            <span>
              {t.name} ·{" "}
              {t.status === "pending"
                ? "Aguardando aprovação"
                : "Entrada recusada"}
            </span>
            <button
              onClick={() => {
                if (lookup(t)?.status === t.status)
                  saveTicket({ ...t, status: "cancelled" });
                refresh();
              }}
            >
              {t.status === "pending" ? "Cancelar" : "Dispensar"}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Requests({
  code,
  save,
}: {
  code: string;
  save: (game: Game) => void;
}) {
  const { all, refresh } = useEntries(code);
  const entries = all.filter((t) => t.status === "pending");
  const phones = new Map<string, string[]>();
  for (const t of uniqueApproved(all))
    if (t.device)
      phones.set(t.device, [...(phones.get(t.device) ?? []), t.name]);
  const [notice, setNotice] = useState("");
  function decide(t: Admission, allow: boolean) {
    if (lookup(t)?.status === "pending") {
      try {
        if (allow) save(switchPlayer(read(code), t.name));
      } catch (e) {
        setNotice((e as Error).message);
        return;
      }
      saveTicket({ ...t, status: allow ? "approved" : "declined" });
      setNotice(
        allow
          ? t.name + " entrou no grupo."
          : "Pedido de " + t.name + " recusado.",
      );
    }
    refresh();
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
              <b>
                {t.name}
                {t.sharedWith && <small>Mesmo celular de {t.sharedWith}</small>}
              </b>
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
      {[...phones].map(
        ([id, names]) =>
          names.length > 1 && (
            <div className="sharedBadge" key={id}>
              <Smartphone size={16} />
              <span>Mesmo celular · {names.join(" e ")}</span>
            </div>
          ),
      )}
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
