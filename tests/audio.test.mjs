import test from "node:test";
import assert from "node:assert/strict";
import { createAudioPlayer } from "../js/audio.js";
import { createController } from "../js/controller.js";
import { stateFromSettings } from "../js/quantum.mjs";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function fixture(overrides = {}) {
  const sources = [];
  const gains = [];
  const loads = [];
  const decoded = [];
  const statuses = [];
  let contextCreations = 0;
  const context = {
    state: "running", currentTime: 12, destination: {},
    resume() { this.state = "running"; return Promise.resolve(); },
    decodeAudioData(bytes) { decoded.push(bytes); return Promise.resolve({ originalBytes: bytes, duration: 20 }); },
    createBufferSource() {
      const source = {
        loop: true, starts: [], stops: 0, disconnected: false,
        connect(node) { this.connectedTo = node; },
        disconnect() { this.disconnected = true; },
        start(...args) { this.starts.push(args); },
        stop() { this.stops++; },
      };
      sources.push(source);
      return source;
    },
    createGain() {
      const gain = {
        gain: { values: [], setValueAtTime(value, time) { this.values.push({ value, time }); } },
        connect(node) { this.connectedTo = node; },
        disconnect() { this.disconnected = true; },
      };
      gains.push(gain);
      return gain;
    },
  };
  const player = createAudioPlayer({
    tracks: { gClef: "treble.wav", fClef: "bass.wav" },
    createContext: () => { contextCreations++; return context; },
    fetchArrayBuffer: async (url) => { loads.push(url); return url; },
    ...overrides,
  });
  const report = (status) => statuses.push(status);
  return { player, context, sources, gains, loads, decoded, statuses, report, contextCreations: () => contextCreations };
}

test("missing recordings report truthfully and make no network/audio calls", async () => {
  const f = fixture({ tracks: { gClef: null, fClef: null } });
  f.player.stopAndReset(1);
  await f.player.playFromBeginning({ gClef: .5, fClef: .5 }, 1, f.report);
  assert.deepEqual(f.statuses, ["Audio will be added later."]);
  assert.equal(f.contextCreations(), 0);
  assert.deepEqual(f.loads, []);
});

test("one missing track never creates a one-voice mixture", async () => {
  const f = fixture({ tracks: { gClef: "treble.wav", fClef: null } });
  f.player.stopAndReset(1);
  await f.player.playFromBeginning({ gClef: 1, fClef: 0 }, 1, f.report);
  assert.deepEqual(f.statuses, ["Both audio tracks are needed."]);
  assert.equal(f.sources.length, 0);
});

test("both original buffers start together at offset zero with exact linear gains", async () => {
  const f = fixture();
  const probabilities = stateFromSettings(1, true).probabilities;
  f.player.stopAndReset(1);
  await f.player.playFromBeginning(probabilities, 1, f.report);
  assert.equal(f.sources.length, 2);
  assert.deepEqual(f.sources[0].starts, [[12.025, 0]]);
  assert.deepEqual(f.sources[1].starts, f.sources[0].starts);
  assert.deepEqual(f.decoded, ["treble.wav", "bass.wav"]);
  assert.equal(f.sources[0].buffer.originalBytes, "treble.wav");
  assert.equal(f.sources[1].buffer.originalBytes, "bass.wav");
  for (const [index, voice] of ["gClef", "fClef"].entries()) {
    assert.equal(f.sources[index].loop, false);
    assert.equal(f.gains[index].gain.values[0].value, probabilities[voice]);
    assert.equal(f.gains[index].gain.values[0].time, 12.025);
    assert.equal(f.sources[index].connectedTo, f.gains[index]);
    assert.equal(f.gains[index].connectedTo, f.context.destination);
  }
  assert.equal(f.statuses.at(-1), "Playing audio.");
});

test("zero probability is silent and fixed reference/master gains apply without remapping", async () => {
  const f = fixture({ referenceGains: { gClef: .8, fClef: .9 }, masterGain: .7 });
  f.player.stopAndReset(1);
  await f.player.playFromBeginning({ gClef: 0, fClef: 1 }, 1, f.report);
  assert.equal(f.gains[0].gain.values[0].value, 0);
  assert.equal(f.gains[1].gain.values[0].value, .9 * .7);
  assert.equal(f.sources.length, 2);
});

test("repeated Measure stops all previous sources and reuses cached buffers", async () => {
  const f = fixture();
  const controller = createController({ audio: f.player, render() {}, onAudioStatus: f.report });
  await controller.dispatch({ type: "measure" });
  const oldEnded = f.sources[0].onended;
  f.context.currentTime = 15;
  await controller.dispatch({ type: "measure" });
  assert.equal(f.sources.length, 4);
  for (const source of f.sources.slice(0, 2)) {
    assert.equal(source.stops, 1);
    assert.equal(source.disconnected, true);
  }
  assert.deepEqual(f.sources[2].starts, [[15.025, 0]]);
  assert.deepEqual(f.sources[3].starts, [[15.025, 0]]);
  assert.equal(f.loads.length, 2);
  assert.equal(f.decoded.length, 2);
  const statusCount = f.statuses.length;
  oldEnded();
  assert.equal(f.statuses.length, statusCount);
  controller.dispatch({ type: "refresh" });
  await controller.dispatch({ type: "measure" });
  assert.equal(f.loads.length, 2, "Refresh keeps the decoded buffer cache");
});

for (const action of [{ type: "phase", phaseStep: 0 }, { type: "shake" }, { type: "refresh" }]) {
  test(`${action.type} during loading prevents all stale starts`, async () => {
    const loading = deferred();
    const f = fixture({ fetchArrayBuffer: () => loading.promise });
    const controller = createController({ audio: f.player, render() {}, onAudioStatus: f.report });
    const pending = controller.dispatch({ type: "measure" });
    controller.dispatch(action);
    loading.resolve(new ArrayBuffer(4));
    await pending;
    assert.equal(f.sources.length, 0);
    assert.equal(f.statuses.at(-1), "");
  });
}

test("cancel during decoding prevents stale playback", async () => {
  const decoding = deferred();
  const f = fixture();
  f.context.decodeAudioData = () => decoding.promise;
  f.player.stopAndReset(1);
  const pending = f.player.playFromBeginning({ gClef: .5, fClef: .5 }, 1, f.report);
  await Promise.resolve();
  f.player.stopAndReset(2);
  decoding.resolve({ duration: 20 });
  await pending;
  assert.equal(f.sources.length, 0);
  assert.ok(!f.statuses.includes("Playing audio."));
});

test("resume is requested during the gesture; cancellation still wins a late resume", async () => {
  const resuming = deferred();
  const f = fixture();
  let resumeCalls = 0;
  f.context.state = "suspended";
  f.context.resume = () => { resumeCalls++; return resuming.promise; };
  f.player.stopAndReset(1);
  const pending = f.player.playFromBeginning({ gClef: .5, fClef: .5 }, 1, f.report);
  assert.equal(resumeCalls, 1);
  f.player.stopAndReset(2);
  f.context.state = "running";
  resuming.resolve();
  await pending;
  assert.equal(f.sources.length, 0);
});

test("rapid repeated Measure while loading starts only the newest pair", async () => {
  const loading = deferred();
  const f = fixture({ fetchArrayBuffer: () => loading.promise });
  const controller = createController({ audio: f.player, render() {}, onAudioStatus: f.report });
  const first = controller.dispatch({ type: "measure" });
  const second = controller.dispatch({ type: "measure" });
  const third = controller.dispatch({ type: "measure" });
  loading.resolve(new ArrayBuffer(4));
  await Promise.all([first, second, third]);
  assert.equal(f.sources.length, 2);
  assert.equal(f.statuses.filter((status) => status === "Playing audio.").length, 1);
});

test("a failed track is reported without playing the other; a later action can retry", async () => {
  let fail = true;
  const f = fixture({ fetchArrayBuffer: async (url) => {
    if (url === "bass.wav" && fail) throw new Error("Missing bass recording");
    return url;
  } });
  f.player.stopAndReset(1);
  await f.player.playFromBeginning({ gClef: .5, fClef: .5 }, 1, f.report);
  assert.equal(f.sources.length, 0);
  assert.equal(f.statuses.at(-1), "Audio could not be played. Please try again.");
  fail = false;
  f.player.stopAndReset(2);
  await f.player.playFromBeginning({ gClef: .5, fClef: .5 }, 2, f.report);
  assert.equal(f.sources.length, 2);
});

test("late loading failure cannot report over a newer action", async () => {
  const loading = deferred();
  const f = fixture({ fetchArrayBuffer: () => loading.promise });
  f.player.stopAndReset(1);
  const pending = f.player.playFromBeginning({ gClef: .5, fClef: .5 }, 1, f.report);
  f.player.stopAndReset(2);
  loading.reject(new Error("Late failure"));
  await pending;
  assert.deepEqual(f.statuses, ["Loading audio…"]);
});

test("failure starting a source silences and disconnects the whole pair", async () => {
  const f = fixture();
  const create = f.context.createBufferSource;
  f.context.createBufferSource = () => {
    const source = create();
    if (f.sources.length === 2) source.start = () => { throw new Error("Start failure"); };
    return source;
  };
  f.player.stopAndReset(1);
  await f.player.playFromBeginning({ gClef: .5, fClef: .5 }, 1, f.report);
  for (const source of f.sources) {
    assert.equal(source.stops, 1);
    assert.equal(source.disconnected, true);
  }
  assert.equal(f.statuses.at(-1), "Audio could not be played. Please try again.");
});

test("completion waits for both voices; stop/reset is safe before and after playback", async () => {
  const f = fixture();
  f.player.stopAndReset(1);
  f.player.stopAndReset(2);
  await f.player.playFromBeginning({ gClef: .5, fClef: .5 }, 2, f.report);
  f.sources[0].onended();
  assert.equal(f.statuses.at(-1), "Playing audio.");
  f.sources[1].onended();
  assert.equal(f.statuses.at(-1), "Playback finished.");
  f.player.stopAndReset(3);
  f.player.stopAndReset(4);
});
