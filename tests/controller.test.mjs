import test from "node:test";
import assert from "node:assert/strict";
import { createController } from "../js/controller.js";
import { stateFromSettings } from "../js/quantum.mjs";

function fixture() {
  const events = [];
  const pending = [];
  const audio = {
    stopAndReset(generation) { events.push({ type: "stop", generation }); },
    playFromBeginning(probabilities, generation, onStatus) {
      events.push({ type: "play", probabilities, generation });
      pending.push(onStatus);
      return Promise.resolve();
    },
  };
  const controller = createController({
    audio,
    render(state, action) { events.push({ type: "render", state, action }); },
    onAudioStatus(status) { events.push({ type: "status", status }); },
  });
  return { controller, events, pending };
}

test("initial state renders without starting audio", () => {
  const { controller, events } = fixture();
  assert.deepEqual(controller.getState(), stateFromSettings(0, false));
  assert.deepEqual(events.map((event) => event.type), ["render"]);
});

test("every action stops first and renders, including unchanged phase/refresh/measure", async () => {
  const { controller, events } = fixture();
  for (const action of [
    { type: "phase", phaseStep: 0 }, { type: "refresh" },
    { type: "shake" }, { type: "measure" }, { type: "measure" },
    { type: "phase", phaseStep: 8 }, { type: "refresh" },
  ]) {
    events.length = 0;
    await controller.dispatch(action);
    assert.deepEqual(events.map((event) => event.type), action.type === "measure"
      ? ["stop", "status", "render", "play"] : ["stop", "status", "render"]);
    assert.equal(events[1].status, "");
    if (action.type === "measure") {
      assert.equal(events[0].generation, events[3].generation);
      assert.deepEqual(events[3].probabilities, events[2].state.probabilities);
    }
  }
});

test("two shakes restore all nine preparations, including their y component", () => {
  const { controller } = fixture();
  for (let phaseStep = 0; phaseStep <= 8; phaseStep++) {
    controller.dispatch({ type: "phase", phaseStep });
    const before = controller.getState();
    controller.dispatch({ type: "shake" });
    controller.dispatch({ type: "shake" });
    assert.deepEqual(controller.getState(), before);
  }
});

test("phase changes preserve shake parity and rebuild preparation before Hadamard", () => {
  const { controller } = fixture();
  controller.dispatch({ type: "shake" });
  for (let phaseStep = 0; phaseStep <= 8; phaseStep++) {
    controller.dispatch({ type: "phase", phaseStep });
    assert.deepEqual(controller.getState(), stateFromSettings(phaseStep, true));
  }
});

test("Measure recomputes without changing phase, shake, vector, or predictions", async () => {
  const { controller, events } = fixture();
  for (const shake of [false, true]) {
    controller.dispatch({ type: "refresh" });
    if (shake) controller.dispatch({ type: "shake" });
    for (let phaseStep = 0; phaseStep <= 8; phaseStep++) {
      controller.dispatch({ type: "phase", phaseStep });
      const before = controller.getState();
      await controller.dispatch({ type: "measure" });
      assert.deepEqual(controller.getState(), before);
      assert.notEqual(controller.getState(), before);
      assert.equal(events.at(-2).action, "measure");
      assert.deepEqual(events.at(-1).probabilities, before.probabilities);
    }
  }
});

test("Refresh restores phase zero and 50/50 from every possible setting", () => {
  const { controller } = fixture();
  for (const shake of [false, true]) {
    for (let phaseStep = 0; phaseStep <= 8; phaseStep++) {
      controller.dispatch({ type: "phase", phaseStep });
      if (shake) controller.dispatch({ type: "shake" });
      controller.dispatch({ type: "refresh" });
      assert.deepEqual(controller.getState(), stateFromSettings(0, false));
    }
  }
});

test("stale playback status cannot overwrite a newer action's status", async () => {
  const { controller, events, pending } = fixture();
  await controller.dispatch({ type: "measure" });
  controller.dispatch({ type: "phase", phaseStep: 1 });
  const eventCount = events.length;
  pending[0]("Playing audio.");
  assert.equal(events.length, eventCount);
  await controller.dispatch({ type: "measure" });
  pending[0]("Playback finished.");
  pending[1]("Audio will be added later.");
  assert.equal(events.at(-1).status, "Audio will be added later.");
});

test("audio receives an immutable snapshot at full precision", async () => {
  const { controller, events } = fixture();
  controller.dispatch({ type: "phase", phaseStep: 1 });
  controller.dispatch({ type: "shake" });
  await controller.dispatch({ type: "measure" });
  const snapshot = events.at(-1).probabilities;
  assert.equal(snapshot.gClef, (1 + Math.cos(Math.PI / 4)) / 2);
  assert.notEqual(snapshot.gClef, .854);
  assert.ok(Object.isFrozen(snapshot));
  controller.dispatch({ type: "refresh" });
  assert.notDeepEqual(snapshot, controller.getState().probabilities);
});
