import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fresh, catalogue, change, replace } from "./logic.js";
import fs from "node:fs";
function project() {
  return {
    ...fresh(),
    docs: JSON.parse(fs.readFileSync("web/example.json")),
    products: catalogue(fs.readFileSync("web/Evidence.csv", "utf8")),
  };
}
test("blocked line excluded", () => {
  let s = compute(project());
  assert.equal(s.ready, false);
  assert.equal(s.subtotal, 5570.15);
  assert.equal(s.clear.length, 7);
});
test("revision and total", () => {
  let p = project();
  p.docs[2].records[2].fields.fire = "FD60";
  let s = compute(p);
  assert.ok(s.ready);
  assert.equal(s.subtotal, 6422.44);
  assert.equal(s.gross, 7820.93);
});
test("unsupported design held even after review", () => {
  let p = project();
  p.edits.D01 = { values: { db: 45 }, reason: "review" };
  assert.ok(compute(p).rows[0].held);
});
test("duplicate and missing records", () => {
  let p = project();
  p.docs[0].records[0].id = "D02";
  assert.equal(compute(p).clear.length, 5);
});
test("invalidate previous approval", () => {
  let p = project();
  p.sign = {};
  p.edits.D03 = {};
  replace(p, p.docs[1]);
  assert.equal(p.sign, null);
  assert.deepEqual(p.edits, {});
});
test("unknown columns rejected in evidence table", () =>
  assert.throws(() => catalogue("A,B\n1,2")));
test("rate change updates unit cost", () => {
  let p = project();
  let s = compute(p);
  p.rates.labour += 10;
  assert.equal(compute(p).rows[0].cost.unit - s.rows[0].cost.unit, 16);
});
