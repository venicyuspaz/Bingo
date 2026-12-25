import test from "node:test";
import assert from "node:assert/strict";
import { demo, valid, progress, toggle } from "../src/game.ts";
import { prizeProgress } from "../src/prizes.ts";
import { deal } from "../src/cards.ts";
test("cartelas individuais válidas, sem repetição e sem atribuição se o formato esgotar", () => {
  for (const f of Object.values(presets)) {
    const issued = new Set();
    for (let i = 0; i < 100; i++) assert.ok(valid(deal(f, issued), f));
    assert.equal(issued.size, 100);
  }
  const tiny = { ...presets.custom, balls: 1, count: 1, cols: 1 };
  const issued = new Set();
  assert.deepEqual(deal(tiny, issued), [1]);
  assert.throws(() => deal(tiny, issued), /cartelas diferentes/);
});
test("prêmios de linha por pessoa, célula e rodada", () => {
  const p = { name: "Ana", card: demo, marks: demo.slice(0, 5) };
  const round = {
    ...start(),
    plan: {
      order: "parallel",
      items: [
        { rule: "full", name: "Cesta" },
        { rule: "row", name: "Caneca" },
        { rule: "straight", name: "Livro" },
      ],
    },
  };
  const first = prizeProgress(round, p, "row");
  assert.equal(first.left, 0);
  round.claims.push({
    ...p,
    status: "Confirmado",
    prize: 1,
    at: 5,
    line: first.line,
  });
  assert.ok(prizeProgress(round, p, "straight").left > 0);
  const more = { ...p, marks: demo.slice(0, 10) };
  assert.equal(prizeProgress(round, more, "straight").left, 0);
  assert.notEqual(prizeProgress(round, more, "straight").line, first.line);
  round.plan.repeatLines = false;
  for (const rule of ["line", "row", "col", "straight", "diagonal"])
    assert.ok(prizeProgress(round, more, rule).reason);
  assert.equal(prizeProgress(round, { ...p, name: "Rui" }, "row").reason, "");
  for (const rule of ["full", "corners", "double"])
    assert.equal(prizeProgress(round, p, rule).reason, "");
  round.claims = [];
  assert.equal(prizeProgress(round, p, "row").reason, "");
});
import { openPrizes, canAward, readPlan } from "../src/prizes.ts";
test("mista só avança com todas as confirmações e preserva os IDs", () => {
  const round = {
    ...start(false, true),
    plan: {
      order: "mixed",
      items: [
        { name: "Principal", rule: "full", stage: 3 },
        { name: "A", rule: "row", stage: 1 },
        { name: "B", rule: "col", stage: 1 },
        { name: "C", rule: "corners", stage: 2 },
      ],
    },
  };
  const ids = () => openPrizes(round).map((a) => a.id);
  assert.deepEqual(ids(), [1, 2]);
  round.claims.push(
    { name: "Ana", prize: 1, status: "Confirmado" },
    { name: "Lia", prize: 2, status: "Recusado" },
  );
  assert.deepEqual(ids(), [2]);
  assert.equal(canAward(round, 0), false);
  round.claims.push({ name: "Lu", prize: 2, status: "Confirmado" });
  assert.deepEqual(ids(), [3]);
  round.claims.push({ name: "Lia", prize: 3, status: "Confirmado" });
  assert.deepEqual(ids(), [0]);
});
test("brindes em sequência, duplicidade, principal e histórico", () => {
  const f = presets[60],
    card = example(f);
  const me = { name: "Nina", card, marks: card };
  const round = {
    ...start(false, true),
    format: f,
    draws: card,
    plan: {
      order: "before",
      items: [
        { name: "Cesta", rule: "full" },
        { name: "Caneca", rule: "row" },
        { name: "Livro", rule: "col" },
      ],
    },
  };
  assert.deepEqual(
    openPrizes(round).map((a) => a.id),
    [1],
  );
  assert.ok(
    review(me, card.slice(0, 5), false, { ...f, rule: "row" }).left === 0,
  );
  assert.ok(
    review(me, card.slice(0, 5), false, { ...f, rule: "col" }).left > 0,
  );
  assert.deepEqual(
    readPlan(encodeURIComponent(JSON.stringify(round.plan)), f),
    round.plan,
  );
  round.claims.push({ ...me, status: "Confirmado", prize: 1, at: 5 });
  assert.ok(!canAward(round, 1));
  assert.ok(canAward(round, 2));
  assert.equal(summarize(round, me, 1).rows[0].at, undefined);
  round.plan.order = "after";
  assert.ok(canAward(round, 0));
  assert.ok(!canAward(round, 2));
  round.plan.order = "parallel";
  assert.deepEqual(
    openPrizes(round).map((a) => a.id),
    [0, 2],
  );
  round.claims.push({ ...me, status: "Confirmado", prize: 0, at: 20 });
  const report = summarize(round, me, 1);
  assert.equal(report.rows[0].at, 20);
  assert.match(summaryText(report), /Caneca · Linha horizontal — Nina/);
  assert.match(summaryText(report), /Livro · Coluna vertical — Sem ganhador/);
});
import {
  presets,
  example,
  problem,
  decode,
  encode,
  patterns,
  ballLabel,
} from "../src/format.ts";
test("modelos, convite e validação de cartela", () => {
  for (const f of Object.values(presets)) {
    assert.equal(problem(f), "");
    assert.deepEqual(decode(encode(f)), f);
    const card = example(f);
    assert.ok(valid(card, f));
    assert.equal(card.filter(Boolean).length, f.count);
    assert.equal(progress(card, card.filter(Boolean), f).percent, 100);
    assert.ok(!valid(card.with(0, f.balls + 1), f));
  }
  assert.ok(problem({ ...presets.custom, balls: 10 }));
  assert.equal(decode("90-15-0-0-ticket-row"), undefined);
  assert.equal(ballLabel(90, presets[90]), "90");
  const f = presets[90],
    card = example(f);
  const marks = card.slice(0, 9).filter(Boolean);
  assert.equal(marks.length, 5);
  assert.ok(review({ name: "Teste", card, marks }, marks, false, f).valid);
  assert.equal(progress(card, [], f).left, 5);
  const two = { ...f, rule: "double" };
  const winning = card.filter((n, i) => n && (i < 9 || i >= 18));
  assert.equal(progress(card, marks, two).left, 5);
  assert.equal(progress(card, winning.slice(1), two).left, 1);
  assert.equal(progress(card, winning, two).completed, 1);
  assert.ok(
    review({ name: "Teste", card, marks: winning }, winning, false, two).valid,
  );
  assert.ok(!valid(card.with(0, 0).with(14, 51), f));
});
test("quatro cantos e cartela personalizada", () => {
  const f = { ...presets.custom, rule: "corners" };
  const card = example(f),
    marks = [1, 5, 16, 20];
  assert.equal(patterns(f).length, 1);
  assert.equal(progress(card, marks, f).completed, 1);
  assert.equal(progress(card, marks, presets.custom).left, 16);
  const report = summarize(
    { ...start(), format: f, draws: [1, 5, 16] },
    { name: "Júlia", card, marks },
    1,
  );
  assert.deepEqual(report.rows[0].missing, [20]);
  assert.match(summaryText(report), /Por uma bola · 20/);
});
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
