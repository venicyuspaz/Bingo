import { type Report, rule, dateLabel, result } from "./report";
import { rules } from "./format";
export async function poster(r: Report) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const ink = "#182354",
    green = "#84f3cb",
    gold = "#ffdb72";
  const heights = r.rows.map(
    (row) => 122 + Math.floor(Math.max(0, row.missing.length - 1) / 8) * 38,
  );
  const height =
    488 + (r.gifts?.length ?? 0) * 116 + heights.reduce((a, b) => a + b, 0);
  const scale = Math.min(1.5, 14000 / height);
  canvas.width = 800 * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    max = 682,
  ) {
    ctx.fillStyle = color;
    ctx.font = "800 " + size + 'px "Manrope Variable", sans-serif';
    ctx.fillText(value, x, y, max);
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    color: string,
  ) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }
  const bg = ctx.createLinearGradient(0, 0, 800, height);
  bg.addColorStop(0, ink);
  bg.addColorStop(1, "#5437ba");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 800, height);
  text(
    "BINGO     /     RODADA " + r.number,
    48,
    r.groupName ? 40 : 70,
    24,
    green,
  );
  if (r.groupName) text(r.groupName, 48, 78, 29, "white", 480);
  text("Fim de jogo!", 45, 161, 75, "white", 495);
  text(rule(r), 48, 215, 28, "white");
  const wins = r.gifts?.length
    ? r.gifts.filter((g) => g.winner).length
    : r.rows.filter((row) => row.at).length;
  const near = r.rows.filter((row) => row.missing.length === 1).length;
  for (const [x, y, radius, color, value] of [
    [675, 93, 53, green, "I"],
    [591, 147, 63, gold, "B"],
    [712, 195, 48, "#ff9bb3", "O"],
  ] as const) {
    box(x - radius, y - radius, radius * 2, radius * 2, radius, color);
    box(
      x - radius * 0.65,
      y - radius * 0.65,
      radius * 1.3,
      radius * 1.3,
      radius,
      "white",
    );
    ctx.textAlign = "center";
    text(value, x, y + 14, 38, ink);
    ctx.textAlign = "left";
  }
  [
    [r.count, "Bolas sorteadas"],
    [wins, "Vitórias"],
    [near, "Por uma bola"],
  ].forEach(([n, title], i) => {
    const x = 46 + i * 240;
    box(x, 261, 226, 108, 22, "#ffffff1f");
    text(String(n), x + 21, 313, 42, i === 1 ? gold : "white");
    text(String(title), x + 21, 347, 21, "white");
  });
  let y = 396;
  for (const gift of r.gifts ?? []) {
    box(46, y, 708, 104, 20, gift.id === 0 ? gold : green);
    text(
      (gift.stage ? "Etapa " + gift.stage + " · " : "") +
        (gift.id === 0 ? "Principal" : "Extra " + gift.id) +
        " · " +
        gift.name,
      68,
      y + 39,
      28,
      ink,
      650,
    );
    text(
      rules[gift.rule] +
        "  /  " +
        (gift.winner
          ? gift.winner + " · " + gift.at + "ª bola"
          : "Sem ganhador"),
      68,
      y + 80,
      23,
      ink,
      650,
    );
    y += 116;
  }
  r.rows.forEach((row, i) => {
    box(46, y, 708, heights[i] - 10, 21, row.at ? gold : "white");
    text(row.name, 69, y + 45, 32, ink, 495);
    text(row.hits + "/" + (r.format?.count ?? 24), 610, y + 44, 26, ink, 132);
    const words = result(row, r.format).split(" ");
    let line = "",
      offset = 0;
    ctx.font = '800 23px "Manrope Variable", sans-serif';
    for (const word of words) {
      if (ctx.measureText(line + word).width > 650) {
        text(line, 69, y + 82 + offset, 23, ink);
        offset += 38;
        line = "";
      }
      line += word + " ";
    }
    text(line, 69, y + 82 + offset, 23, ink);
    y += heights[i];
  });
  text(dateLabel(r) + "    •    Acertos pelo sorteio", 48, y + 47, 23, "white");
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(
              new File([blob], "bingo-rodada-" + r.number + ".png", {
                type: "image/png",
              }),
            )
          : reject(new Error("PNG")),
      "image/png",
    ),
  );
}
