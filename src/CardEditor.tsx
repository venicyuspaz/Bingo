import { useState, useEffect } from "react";
import { Camera, Star } from "lucide-react";
import { letters, valid } from "./game";
import { Button } from "./ui/button";

export function CardEditor({ save }: { save: (card: number[]) => void }) {
  const [photo, setPhoto] = useState("");
  const [card, setCard] = useState<number[]>(Array(25).fill(0));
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
      <div className="board edit">
        {letters.map((l) => (
          <b key={l}>{l}</b>
        ))}
        {card.map((n, i) =>
          i === 12 ? (
            <span key={i}>
              <Star />
            </span>
          ) : (
            <input
              key={i}
              aria-label={letters[i % 5] + " linha " + (1 + Math.floor(i / 5))}
              inputMode="numeric"
              maxLength={2}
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
        Use números distintos por coluna. B 1–15 · I 16–30 · N 31–45 · G 46–60 ·
        O 61–75.
      </p>
      <Button disabled={!valid(card)} onClick={() => save(card)}>
        Usar esta cartela e zerar marcas
      </Button>
    </>
  );
}
