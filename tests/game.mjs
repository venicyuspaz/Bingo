import test from "node:test";
import assert from "node:assert/strict";
import { demo, valid, progress, toggle } from "../src/game.ts";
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
