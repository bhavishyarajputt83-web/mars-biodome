import test from "node:test";
import assert from "node:assert/strict";
import {
  run,
  start,
  step,
  validate,
  partial,
  summary,
  csv,
  base,
  presets,
  DT,
  SOL,
} from "../src/model.ts";
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + " vs " + b);
test("one sol and pressure units", () => {
  close(DT * 24, SOL);
  const s = start(base);
  close(partial(s.o, s.temp), 20.9);
  close(partial(s.o + s.co + s.inert, s.temp), 100);
  close(run(base, 1, "off")[24].crew, (base.crew * 0.84 * SOL) / 24);
});
test("no photons, no production, respiration continues", () => {
  const s = step({ ...start(base), i: 12 }, { ...base, led: 0 }, "off");
  close(s.gross, 0);
  assert.ok(s.need > 0);
});
test("finite dry stock and no negative inventories", () => {
  for (const a of [
    run({ ...base, ice: 0 }, 7, "auto"),
    run({ ...base, leak: 2, crew: 12, backup: 0 }, 90, "off"),
    run(base, 90, "blackout"),
  ]) {
    for (const s of a)
      for (const k of [
        "o",
        "co",
        "inert",
        "water",
        "battery",
        "reserve",
        "makeup",
      ])
        assert.ok(Number.isFinite(s[k]) && s[k] >= 0, k);
  }
  assert.equal(run({ ...base, ice: 0 }, 7, "off").at(-1).production, 0);
});
test("A and B fork identically, only A receives machine oxygen", () => {
  const a = run(base, 30, "auto"),
    b = run(base, 30, "off");
  assert.deepEqual(a[0], b[0]);
  assert.ok(a.at(-1).generated > 0);
  close(b.at(-1).generated, 0);
  assert.equal(summary(b).status, "fall");
  assert.ok(run(base, 30, "off", 48).at(-1).generated > 0);
});
test("complete gas ledger for oxygen and photosynthesis", () => {
  for (const m of ["auto", "off", "blackout"]) {
    const a = run(base, 90, m),
      s = a.at(-1);
    close(
      (s.o - a[0].o) * 0.032,
      s.production + s.generated + s.delivered - s.loss - s.crew - s.resp,
    );
  }
  const s = start(base),
    n = step(s, { ...base, dose: 0, leak: 0 }, "off");
  close(n.co + n.o, s.co + s.o);
});
test("dust reduces available solar energy and biological output", () => {
  const s = start(base),
    a = step(s, base, "off"),
    b = step(s, { ...base, dust: 100 }, "off");
  assert.ok(b.solar < a.solar && b.gross < a.gross);
});
test("both surplus and deficit examples", () => {
  const z = run({ ...base, ...presets[2][2] }, 30, "off").at(-1);
  assert.ok(z.production > z.crew + z.resp);
  assert.equal(run(base, 7, "breach").length, 2);
});
test("repeatability, bounds and export", () => {
  const a = run(base, 7, "auto");
  assert.deepEqual(a, run(base, 7, "auto"));
  assert.equal(csv(a, a).split("\n").length, 339);
  assert.deepEqual(validate({ crew: Infinity, area: 9000, medium: -1 }), {
    ...base,
    area: 500,
    medium: 0,
  });
});
