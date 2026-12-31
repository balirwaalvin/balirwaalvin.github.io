import test from "node:test";
import assert from "node:assert/strict";
import { Phone, CODE } from "../js/ussd.js";
import { newLoan, move, PEOPLE } from "../js/loan.js";
import { GATES, turn, chanceOfZero } from "../js/qubit.js";

const dial = (p, keys) => [...keys].forEach((k) => p.press(k));
const open = (opts) => { const p = new Phone(opts); dial(p, CODE); p.press("call"); return p; };

test("dialling the code opens the menu; anything else is refused", () => {
  assert.equal(open().mode, "menu");
  const p = new Phone(); dial(p, "123"); p.press("call");
  assert.match(p.text, /invalid MMI/);
  p.press("*"); assert.equal(p.text, "*");
});
test("menu paths reach their page action", () => {
  const seen = []; const p = open({ onAction: (a) => seen.push(a) });
  dial(p, "111"); assert.deepEqual(seen, [{ go: "pdm" }]);
  dial(p, "004"); p.press("1"); assert.deepEqual(seen[1], { open: "email" });
});
test("0 switches to Luganda and back", () => {
  const p = open(); p.press("0"); assert.match(p.text, /Emirimu/); p.press("0"); assert.match(p.text, /My work/);
});
test("snake eats, grows, cannot reverse and dies on itself", () => {
  const p = open({ random: () => 0 }); p.press("5");
  p.press("4"); assert.equal(p.snake.turns.length, 0);
  for (let i = 0; i < 8; i++) p.tick();
  assert.equal(p.snake.score, 1); assert.equal(p.snake.body.length, 4);
  p.snake.body = [[5, 5], [4, 5], [4, 6], [5, 6], [6, 6], [6, 5]]; p.snake.dir = [1, 0];
  dial(p, "8"); p.tick(); assert.equal(p.snake.over, true);
});
test("the appraiser cannot approve; another official can", () => {
  const [peter, ruth, josephine, esther] = PEOPLE, l = newLoan();
  assert.equal(move(l, "submit", esther).ok, false);
  assert.equal(move(l, "pay", ruth).ok, false);
  move(l, "submit", peter); move(l, "appraise", ruth);
  assert.match(move(l, "approve", ruth).message, /cannot also decide/);
  assert.equal(l.status, "Appraised");
  assert.ok(move(l, "approve", josephine).ok); assert.ok(move(l, "pay", ruth).ok);
  assert.equal(l.log.length, 7);
});
test("gates act as they should on |0>", () => {
  const g = (v, n) => turn(v, GATES[n].axis, GATES[n].angle), z = [0, 0, 1];
  assert.ok(Math.abs(chanceOfZero(g(z, "H")) - 0.5) < 1e-9);
  assert.ok(chanceOfZero(g(z, "X")) < 1e-9);
  assert.ok(chanceOfZero(g(g(z, "H"), "H")) > 1 - 1e-9);
});
