import { requestEntry, type Admission } from "./admission";
import { Settings } from "./Settings";
import { PrizeEditor } from "./PrizePanel";
import { planError, type Plan } from "./prizes";
import {
  classic,
  problem,
  encode,
  decode,
  description,
  type Format,
} from "./format";
import { useState } from "react";
import { Copy, LogIn } from "lucide-react";
import { Button } from "./ui/button";
import { codePattern, createGroup, read, type Game } from "./groups";
type Props = {
  wait: (t: Admission) => void;
  currentPlan?: Plan;
  code: string;
  current: Format;
  invite: string;
  owner: string;
  enter: (id: string, game: Game, created: boolean) => void;
  mode: "create" | "join" | "info";
  close: () => void;
};
export function GroupPanel({
  wait,
  currentPlan,
  current,
  code,
  invite,
  owner,
  enter,
  mode,
  close,
}: Props) {
  const [format, changeFormat] = useState(classic);
  const [plan, setPlan] = useState<Plan>();
  const active: Format = plan ? { ...format, rule: "full" } : format;
  const invited = invite
    ? decode(new URLSearchParams(location.search).get("format"))
    : undefined;
  const [id, setId] = useState(invite);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const create = mode === "create";
  const link =
    location.origin +
    location.pathname +
    "?format=" +
    encode(current) +
    "#" +
    code +
    (currentPlan ? "~" + encodeURIComponent(JSON.stringify(currentPlan)) : "");
  const clean = name.trim().replace(/\s+/g, " ").normalize();
  const ready =
    !!clean &&
    (create
      ? !problem(active) && !planError(plan, active)
      : codePattern.test(id));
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
          ? "Grupo " + code
          : create
            ? "Criar grupo"
            : "Entrar no grupo"}
      </h2>
      {mode === "info" ? (
        <>
          <p>{description(current)}</p>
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
              const result = createGroup(clean, active);
              result.game.round.plan = plan;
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
          {create ? (
            <>
              <Settings value={active} prizes={!!plan} change={changeFormat} />
              {!problem(active) && (
                <PrizeEditor plan={plan} format={active} change={setPlan} />
              )}
            </>
          ) : invited && id === invite ? (
            <p>{description(invited)}</p>
          ) : null}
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
              Grupo {id} · {read(id).owner}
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
