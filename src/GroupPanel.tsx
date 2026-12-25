import { requestEntry, type Admission } from "./admission";

import { useState } from "react";
import { Copy, LogIn } from "lucide-react";
import { Button } from "./ui/button";
import { codePattern, createGroup, read, type Game } from "./groups";
type Props = {
  groupName?: string;
  wait: (t: Admission) => void;

  code: string;

  invite: string;
  owner: string;
  enter: (id: string, game: Game, created: boolean) => void;
  mode: "create" | "join" | "info";
  close: () => void;
};
export function GroupPanel({
  groupName,
  wait,

  code,
  invite,
  owner,
  enter,
  mode,
  close,
}: Props) {
  const [id, setId] = useState(invite);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const localTitle = codePattern.test(id) ? read(id).groupName : undefined;
  const invitedTitle =
    localTitle ||
    (invite
      ? new URLSearchParams(location.hash.split("&")[1])
          .get("grupo")
          ?.slice(0, 48)
      : "");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const create = mode === "create";
  const link =
    location.origin +
    location.pathname +
    "#" +
    code +
    (groupName
      ? "&" + new URLSearchParams({ grupo: groupName }).toString()
      : "");
  const clean = name.trim().replace(/\s+/g, " ").normalize();
  const ready = !!clean && (create || codePattern.test(id));
  const saved = create
    ? Object.keys(localStorage)
        .filter((k) => k.startsWith("bingo:") && codePattern.test(k.slice(6)))
        .map((k) => k.slice(6))
        .filter((id) => read(id).owner)
    : [];
  return (
    <section className="groups">
      <h2>
        {mode === "info"
          ? groupName || "Grupo " + code
          : create
            ? "Criar grupo"
            : invitedTitle || "Entrar no grupo"}
      </h2>
      {mode === "info" ? (
        <>
          {groupName && <strong>Código do grupo · {code}</strong>}

          {owner && <p>Organizador · {owner}</p>}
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
                setError("Selecione e copie o link acima.");
              }
            }}
          >
            <Copy />
            {copied ? "Link copiado" : "Copiar convite"}
          </Button>
          <p>
            O código já vai no link. Para testar, abra o convite em outra aba
            deste navegador e aprove a entrada no painel.
          </p>
          <Button onClick={close}>
            <LogIn />
            Abrir painel
          </Button>
        </>
      ) : (
        <form
          autoComplete="off"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!ready) return;

            if (create) {
              const result = createGroup(clean, title);

              enter(result.code, result.game, true);
              return;
            }
            try {
              wait(requestEntry(id, clean));
            } catch (err) {
              setError((err as Error).message);
            }
          }}
        >
          {create && (
            <label>
              Nome do grupo (opcional)
              <input
                placeholder="Ex. Família Silva"
                maxLength={48}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
          )}
          {!create && (
            <label>
              Código do grupo
              <input
                required
                value={id}
                readOnly={!!invite}
                className={invite ? "fixedCode" : ""}
                maxLength={6}
                autoCapitalize="characters"
                placeholder="Ex. ABC123"
                onChange={(e) => setId(e.target.value.toUpperCase().trim())}
              />
            </label>
          )}
          <label>
            Seu nome
            <input
              required
              autoFocus={!!invite}
              maxLength={24}
              placeholder={
                create
                  ? "Nome do organizador"
                  : "Como quer aparecer na partida?"
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {!create && (
            <p>
              O administrador precisa aprovar sua entrada. Repetir o nome
              recupera a cartela após a aprovação.
            </p>
          )}
          {create && (
            <p>
              No painel, escolha a gaiola, a cartela, as regras e os brindes de
              cada jogada.
            </p>
          )}
          <Button disabled={!ready}>
            <LogIn />
            {create ? "Criar grupo" : "Solicitar entrada"}
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      {saved.length > 0 && (
        <details className="resume">
          <summary>Retomar grupo criado neste navegador</summary>
          {saved.map((id) => (
            <button
              type="button"
              key={id}
              onClick={() => enter(id, read(id), true)}
            >
              {read(id).groupName ? read(id).groupName + " · " : "Grupo "}
              {id} · {read(id).owner}
            </button>
          ))}
        </details>
      )}
      <p>
        Protótipo local. A partida fica neste navegador. Os aparelhos ainda não
        sincronizam.
      </p>
    </section>
  );
}
