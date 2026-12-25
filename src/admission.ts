import { read } from "./groups";

export type Admission = {
  id: string;
  code: string;
  name: string;
  device?: string;
  sharedWith?: string;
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
export function entriesFor(code: string): Admission[] {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix(code)))
    .map((k) => JSON.parse(localStorage.getItem(k) ?? "null"))
    .filter(Boolean);
}
export function pendingEntries(code: string) {
  return entriesFor(code).filter((t) => t.status === "pending");
}
export function deviceId(code: string) {
  const key = "bingo-device:" + code;
  const id = localStorage.getItem(key) ?? crypto.randomUUID();
  localStorage.setItem(key, id);
  return id;
}
export function requestEntry(code: string, name: string, sharedWith?: string) {
  name = name.trim().replace(/\s+/g, " ").normalize();
  if (!name) throw new Error("Informe o nome do jogador.");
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
  const device = deviceId(code);
  const approvedHere = entriesFor(code).filter(
    (t) => t.device === device && t.status === "approved",
  );
  if (
    sharedWith &&
    approvedHere.some(
      (t) =>
        t.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"),
    )
  )
    throw new Error("Esse nome já tem uma cartela. Use outro nome ou apelido.");
  const companion =
    sharedWith ?? approvedHere.find((t) => t.name !== name)?.name;
  return saveTicket({
    id: crypto.randomUUID(),
    code,
    name,
    device,
    sharedWith: companion,
    status: "pending",
  });
}
export function approved(ticket?: Admission) {
  return !!ticket && lookup(ticket)?.status === "approved";
}
