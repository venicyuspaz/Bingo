import test from "node:test";
import assert from "node:assert/strict";
import { demo, valid, progress, toggle } from "../src/game.ts";
import { summarize, summaryText } from "../src/report.ts";
test("relatório distingue vitória confirmada, objetivo atingido e quase bingo", () => {
  const round = start(true);
  round.claims[0].status = "Confirmado";
  round.claims[1].status = "Recusado";
  const me = { name: "Eu", card: demo, marks: [] };
  const report = summarize(round, me, 1);
  assert.equal(report.rows[0].name, "Maria");
  assert.equal(report.rows[0].at, 8);
  assert.deepEqual(report.rows.find((p) => p.name === "Carlos").missing, [65]);
  assert.match(summaryText(report), /Eu — Completou sem vitória confirmada/);
  assert.ok(!JSON.stringify(report).includes('"card"'));
  const full = summarize(
    { ...round, draws: [3], claims: [], full: true },
    me,
    2,
  );
  assert.equal(full.rows.find((p) => p.name === "Eu").missing.length, 23);
});
import { start, review } from "../src/round.ts";
test("confere a cartela no instante do pedido e exige marcas válidas", () => {
  const {
    draws,
    claims: [maria, carlos],
  } = start(true);
  assert.equal(review(maria, draws, false).valid, true);
  assert.equal(review(maria, draws, true).valid, false);
  assert.deepEqual(review(carlos, draws, false).wrong, [65]);
  const later = [...draws, 65];
  assert.equal(review(carlos, later.slice(0, carlos.at), false).valid, false);
  assert.equal(review(carlos, later, false).valid, true);
  assert.equal(
    review({ ...maria, marks: [...maria.marks, 21] }, draws, false).valid,
    false,
  );
  assert.equal(review({ ...maria, marks: [] }, draws, false).valid, false);
  const marks = demo.filter(Boolean);
  assert.equal(
    review({ name: "Você", card: demo, marks }, marks, true).valid,
    true,
  );
});
test("faixas e números repetidos", () => {
  assert.ok(valid(demo));
  assert.ok(!valid(demo.with(0, 7)));
  assert.ok(!valid(demo.with(0, 16)));
});
test("diagonal, centro livre e cartela cheia", () => {
  assert.equal(progress(demo, [3, 17, 52, 62]).completed, 1);
  assert.deepEqual(progress(demo, demo.filter(Boolean)), {
    left: 0,
    completed: 12,
    percent: 100,
  });
  assert.deepEqual(toggle(toggle([], 7), 7), []);
});
