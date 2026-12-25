import { useState, useEffect } from "react";
import { Share2, Trophy, Download, Copy } from "lucide-react";
import { type Report, result, summaryText, rule, dateLabel } from "./report";
import { poster } from "./poster";
import { Button } from "./ui/button";
import "./report.css";
import { rules } from "./format";
import { orders } from "./prizes";

export function ReportView({
  report: r,
  preview = false,
}: {
  report: Report;
  preview?: boolean;
}) {
  const [asset, setAsset] = useState<{ file: File; url: string }>();
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (preview) return;
    let active = true,
      url = "";
    setAsset(undefined);
    setMessage("");
    poster(r)
      .then((file) => {
        if (active) {
          url = URL.createObjectURL(file);
          setAsset({ file, url });
        }
      })
      .catch(() => setMessage("Use o resumo em texto neste navegador."));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [r, preview]);
  async function share() {
    try {
      if (asset && navigator.canShare?.({ files: [asset.file] }))
        await navigator.share({ files: [asset.file] });
      else if (navigator.share) await navigator.share({ text: summaryText(r) });
      else {
        await navigator.clipboard.writeText(summaryText(r));
        setMessage("Resumo copiado. Cole na conversa do grupo.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setMessage("Baixe a imagem ou copie o texto abaixo.");
    }
  }
  const winners = r.rows.filter((p) => p.at);
  return (
    <article className="report">
      <div className="ribbon">
        {r.groupName && <h3>{r.groupName}</h3>}
        <small>
          {preview ? "PRÉVIA" : "RESULTADO"} · RODADA {r.number}
        </small>
        <h2>
          <Trophy />
          {winners.map((p) => p.name).join(" • ") ||
            (r.gifts?.length
              ? "Principal sem ganhador"
              : "Sem vitória confirmada")}
        </h2>
        <div>
          {rule(r)} · {dateLabel(r)}
        </div>
        <div className="stats">
          {[
            [r.count, "Bolas"],
            [r.rows.length, "Jogadores"],
            [
              r.rows.filter((p) => p.missing.length === 1).length,
              "Por uma bola",
            ],
          ].map(([n, l]) => (
            <div key={l}>
              <b>{n}</b>
              {l}
            </div>
          ))}
        </div>
      </div>
      {!!r.gifts?.length && (
        <section className="gifts">
          <h3>Brindes da rodada</h3>
          {r.order && r.gifts.length > 1 && <p>{orders[r.order]}</p>}
          {r.gifts.map((a) => (
            <div className="giftItem" key={a.id}>
              <div>
                <div>
                  <b>{a.name}</b>
                  <span>
                    {a.stage && "Etapa " + a.stage + " · "}
                    {a.id ? "Extra " + a.id : "Principal"} · {rules[a.rule]}
                  </span>
                </div>
              </div>
              <strong>
                {a.winner ? a.winner + " · " + a.at + "ª bola" : "Sem ganhador"}
              </strong>
            </div>
          ))}
          <h3>Disputa pelo principal</h3>
        </section>
      )}
      {r.rows.map((p) => (
        <div className="standing" key={p.name}>
          <div className="row">
            <h3>{p.name}</h3>
            <b>
              {p.hits}/{r.format?.count ?? 24}
            </b>
          </div>
          <div className={p.at ? "ok" : p.missing.length === 1 ? "missed" : ""}>
            {result(p, r.format)}
          </div>
        </div>
      ))}
      <p>
        Acertos pelo sorteio.{" "}
        {r.full
          ? "A lista mostra as bolas que faltaram na cartela."
          : "Mostramos uma das combinações mais próximas da vitória."}
      </p>
      {!preview && (
        <>
          <Button onClick={share}>
            {typeof navigator.share === "function" ? (
              <>
                <Share2 />
                Compartilhar resultado
              </>
            ) : (
              <>
                <Copy />
                Copiar resumo
              </>
            )}
          </Button>
          {asset && (
            <a className="download" href={asset.url} download={asset.file.name}>
              <Download size={17} />
              Baixar imagem
            </a>
          )}
          {message && <p role="status">{message}</p>}
          <details>
            <summary>Ver texto do relatório</summary>
            <div className="whitespace-pre-wrap">{summaryText(r)}</div>
          </details>
        </>
      )}
    </article>
  );
}
