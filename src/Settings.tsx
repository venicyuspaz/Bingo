import { useState } from "react";
import {
  available,
  description,
  problem,
  presets,
  rules,
  shape,
  example,
  type Format,
  type Rule,
} from "./format";
import "./settings.css";
export function Settings({
  value: f,
  prizes,
  change,
}: {
  value: Format;
  prizes?: boolean;
  change: (next: Format) => void;
}) {
  const [mode, setMode] = useState("75");
  const error = problem(f);
  function update(patch: Partial<Format>) {
    const next = { ...f, ...patch };
    if (
      next.cols &&
      next.cols <= 10 &&
      next.count <= 100 &&
      !available(next).includes(next.rule)
    )
      next.rule = "full";
    change(next);
  }
  return (
    <fieldset className="settings">
      <legend>Formato do bingo</legend>
      <div className="choices">
        {Object.entries(presets).map(([id, p]) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === mode}
            onClick={() => {
              setMode(id);
              change(p);
            }}
          >
            {id === "custom" ? "Personalizar" : id}
          </button>
        ))}
      </div>
      {mode === "custom" && (
        <>
          <div className="sizes">
            {(
              [
                ["balls", "Bolas na gaiola"],
                ["count", "Nº na cartela"],
                ["cols", "Colunas"],
              ] as const
            ).map(([k, title]) => (
              <label key={k}>
                {title}
                <input
                  inputMode="numeric"
                  maxLength={3}
                  value={f[k] || ""}
                  onChange={(e) =>
                    update({ [k]: Number(e.target.value.replace(/\D/g, "")) })
                  }
                />
              </label>
            ))}
          </div>
          <label>
            Distribuição
            <select
              value={f.layout}
              onChange={(e) =>
                update({ layout: e.target.value as Format["layout"] })
              }
            >
              <option value="open">Sem faixas por coluna</option>
              <option value="bands">Faixas por coluna</option>
            </select>
          </label>
        </>
      )}
      {(mode === "75" || mode === "custom") && (
        <button
          type="button"
          className="freeSwitch"
          role="switch"
          aria-checked={f.free}
          onClick={() =>
            update({
              free: !f.free,
              count: mode === "75" ? (f.free ? 25 : 24) : f.count,
            })
          }
        >
          Centro livre <span>{f.free ? "Sim" : "Não"}</span>
        </button>
      )}
      {error ? (
        <p className="bad" role="alert">
          {error}
        </p>
      ) : (
        <>
          {!prizes && (
            <label>
              Regra de vitória
              <select
                value={f.rule}
                onChange={(e) => update({ rule: e.target.value as Rule })}
              >
                {available(f).map((r) => (
                  <option key={r} value={r}>
                    {rules[r]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="sampleFormat">
            <div
              className="mini"
              style={{ gridTemplateColumns: "repeat(" + f.cols + ",1fr)" }}
              aria-hidden
            >
              {example(f)
                .slice(0, f.cols * 10)
                .map((n, i) => (
                  <span
                    key={i}
                    className={
                      n ? "" : i === shape(f).center ? "free" : "blank"
                    }
                  />
                ))}
            </div>
            <div>
              {description(f)}
              {mode === "90" && (
                <div>5 números por linha e 4 espaços vazios.</div>
              )}
            </div>
          </div>
          {mode === "custom" && available(f).length === 1 && (
            <p>
              Disponível apenas cartela cheia. Para jogar por linha, use linhas
              completas de pelo menos duas colunas.
            </p>
          )}
        </>
      )}
    </fieldset>
  );
}
