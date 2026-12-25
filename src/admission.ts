import { read } from "./groups";

export type Admission = {
  id: string;
  code: string;
  name: string;
  status: "pending" | "approved" | "declined" | "cancelled";
};
const prefix = (code: string) => "bingo-entry:" + code + ":";
export function lookup(ticket: Admission): Admission | null {
  const raw = localStorage.getItem(prefix(ticket.code) + ticket.id);
  return raw ? JSON.parse(raw) : null;
}
export function saveTicket(ticket: Admission) {
  localStorage.setItem(prefix(ticket.code) + ticket.id, JSON.stringify(ticket));
  return ticket;
}
export function pendingEntries(code: string): Admission[] {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix(code)))
    .map((k) => JSON.parse(localStorage.getItem(k) ?? "null"))
    .filter((t) => t?.status === "pending");
}
export function requestEntry(code: string, name: string) {
  if (!read(code).owner)
    throw new Error(
      "Grupo não encontrado neste navegador. Confira o código ou abra o convite em outra aba do navegador do administrador.",
    );
  if (
    pendingEntries(code).some(
      (t) =>
        t.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"),
    )
  )
    throw new Error(
      "Já existe um pedido com esse nome. Aguarde a decisão ou use outro nome.",
    );
  return saveTicket({ id: crypto.randomUUID(), code, name, status: "pending" });
}
export function approved(ticket?: Admission) {
  return !!ticket && lookup(ticket)?.status === "approved";
}
