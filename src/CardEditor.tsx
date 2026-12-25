import { shape, grid, range, type Format } from "./format";
import { useState, useEffect } from "react";
import { Camera, Star } from "lucide-react";
import { valid } from "./game";
import { Button } from "./ui/button";

export function CardEditor({
  save,
  format: f,
}: {
  format: Format;
  save: (card: number[]) => void;
}) {
  const { headers: letters, size, center, ticket } = shape(f);
  const [photo, setPhoto] = useState("");
  const [card, setCard] = useState<number[]>(Array(size).fill(0));
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  return (
    <>
      <h2>Minha cartela</h2>
      <p>
        Fotografe a cartela e digite os números abaixo. A foto fica só nesta
        tela.
      </p>
      <label className="photo">
        <Camera size={19} />
        {photo ? "Trocar foto" : "Tirar ou escolher foto"}
        <input
          className="sr-only"
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) setPhoto(URL.createObjectURL(file));
          }}
        />
      </label>
      {photo && (
        <img
          className="max-h-48 mx-auto"
          alt="Sua cartela de referência"
          src={photo}
        />
      )}
      <div
        className={f.cols > 5 ? "board edit compact" : "board edit"}
        style={grid(f)}
      >
        {letters.map((l) => (
          <b key={l}>{l}</b>
        ))}
        {card.map((n, i) =>
          i === center ? (
            <span key={i}>
              <Star />
            </span>
          ) : (
            <input
              key={i}
              aria-label={
                letters[i % f.cols] + " linha " + (1 + Math.floor(i / f.cols))
              }
              inputMode="numeric"
              maxLength={String(f.balls).length}
              value={n || ""}
              onChange={(e) =>
                setCard(
                  card.map((v, j) =>
                    j === i ? Number(e.target.value.replace(/\D/g, "")) : v,
                  ),
                )
              }
            />
          ),
        )}
      </div>
      <p>
        {card.filter(Boolean).length} de {f.count} números. Sem repetição.{" "}
        {ticket && "Deixe quatro casas vazias por linha. "}
        {f.layout === "open"
          ? "Use de 1 a " + f.balls
          : letters
              .map((l, c) => l + " · " + range(f, c).join("–"))
              .join(" / ")}
      </p>
      <Button disabled={!valid(card, f)} onClick={() => save(card)}>
        Usar esta cartela e zerar marcas
      </Button>
    </>
  );
}
