import test from "node:test";
import assert from "node:assert/strict";
import { applyHadamard, displayPercentages, predictOutcomes, stateFromSettings } from "../js/quantum.mjs";
import { project } from "../js/sphere.js";

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} ≠ ${expected}`);
const checkpoints = [100, 85.4, 50, 14.6, 0, 14.6, 50, 85.4, 100];

for (let phaseStep = 0; phaseStep <= 8; phaseStep++) {
  for (const hadamardApplied of [false, true]) {
    test(`phase ${phaseStep}π/4, shake ${hadamardApplied ? "on" : "off"}: full precision and displayed outcomes`, () => {
      const { bloch, probabilities } = stateFromSettings(phaseStep, hadamardApplied);
      const phase = phaseStep * Math.PI / 4;
      close(Math.hypot(bloch.x, bloch.y, bloch.z), 1);
      close(probabilities.gClef + probabilities.fClef, 1);
      close(probabilities.gClef, hadamardApplied ? Math.cos(phase / 2) ** 2 : .5);
      close(probabilities.fClef, hadamardApplied ? Math.sin(phase / 2) ** 2 : .5);
      close(bloch.x, hadamardApplied ? 0 : Math.cos(phase));
      close(bloch.y, hadamardApplied ? -Math.sin(phase) : Math.sin(phase));
      close(bloch.z, hadamardApplied ? Math.cos(phase) : 0);
      const displayed = displayPercentages(probabilities);
      assert.equal(displayed.gClef, hadamardApplied ? checkpoints[phaseStep] : 50);
      close(displayed.gClef + displayed.fClef, 100);
      const twice = applyHadamard(applyHadamard(bloch));
      for (const key of ["x", "y", "z"]) close(twice[key], bloch[key]);
    });
  }
}

test("Hadamard swaps x/z and reverses y, including off-equator vectors", () => {
  const vector = { x: .36, y: -.48, z: .8 };
  assert.deepEqual(applyHadamard(vector), { x: .8, y: .48, z: .36 });
  assert.deepEqual(applyHadamard(applyHadamard(vector)), vector);
});

test("invalid settings are rejected, not normalized", () => {
  for (const phaseStep of [-1, 9, .5, "1", null, undefined, NaN, Infinity]) {
    assert.throws(() => stateFromSettings(phaseStep, false), RangeError);
  }
  for (const applied of [0, 1, "false", null, undefined]) {
    assert.throws(() => stateFromSettings(0, applied), TypeError);
  }
  assert.throws(() => predictOutcomes({ x: 0, y: 0, z: 2 }), RangeError);
});

test("only floating-point overshoot is clamped; audio retains unrounded weights", () => {
  assert.deepEqual(predictOutcomes({ x: 0, y: 0, z: 1 + Number.EPSILON }), { gClef: 1, fClef: 0 });
  const probabilities = stateFromSettings(1, true).probabilities;
  assert.notEqual(probabilities.gClef, .854);
  close(probabilities.gClef, (1 + Math.SQRT1_2) / 2);
});

test("equivalent endpoints keep distinct slider positions", () => {
  for (const shake of [false, true]) {
    const start = stateFromSettings(0, shake);
    const end = stateFromSettings(8, shake);
    assert.equal(start.phaseStep, 0);
    assert.equal(end.phaseStep, 8);
    for (const key of ["x", "y", "z"]) close(start.bloch[key], end.bloch[key]);
    for (const key of ["gClef", "fClef"]) close(start.probabilities[key], end.probabilities[key]);
  }
});

test("orthographic projection keeps north upward and surface points inside the silhouette", () => {
  const north = project({ x: 0, y: 0, z: 1 });
  const south = project({ x: 0, y: 0, z: -1 });
  assert.equal(north.x, 260);
  assert.equal(south.x, 260);
  assert.ok(north.y < 260 && south.y > 260);
  for (let step = 0; step <= 8; step++) {
    for (const shake of [false, true]) {
      const point = project(stateFromSettings(step, shake).bloch);
      assert.ok(Math.hypot(point.x - 260, point.y - 260) <= 170 + 1e-12);
    }
  }
});
