// Optional local QA page only; never imported by the application's entry point.
const frame = document.getElementById("app");
const runButton = document.getElementById("run");
const results = document.getElementById("results");
const checks = [];
const records = { sources: [], gains: [], contexts: [], decoded: 0 };
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const show = () => { results.textContent = JSON.stringify({ status: "running", checks }, null, 2); };
function pass(name, details = {}) { checks.push({ name, passed: true, ...details }); show(); }
async function until(condition, message, timeout = 10000) {
  const deadline = performance.now() + timeout;
  while (!condition()) {
    if (performance.now() > deadline) throw new Error(message);
    await sleep(20);
  }
}

function instrument() {
  const win = frame.contentWindow;
  const NativeContext = win.AudioContext;
  win.AudioContext = class ObservedContext extends NativeContext {
    constructor(...args) {
      super(...args);
      this.monitor = super.createAnalyser();
      this.monitor.fftSize = 2048;
      this.monitor.connect(this.destination);
      records.contexts.push(this);
    }
    async decodeAudioData(...args) {
      const buffer = await super.decodeAudioData(...args);
      records.decoded++;
      return buffer;
    }
    createBufferSource() {
      const source = super.createBufferSource();
      const record = { source, starts: [], stops: 0, disconnected: false };
      const start = source.start.bind(source);
      const stop = source.stop.bind(source);
      const disconnect = source.disconnect.bind(source);
      source.start = (...args) => { record.starts.push(args); return start(...args); };
      source.stop = (...args) => { record.stops++; return stop(...args); };
      source.disconnect = (...args) => { record.disconnected = true; return disconnect(...args); };
      records.sources.push(record);
      return source;
    }
    createGain() {
      const gain = super.createGain();
      const record = { node: gain, weights: [] };
      const setValue = gain.gain.setValueAtTime.bind(gain.gain);
      gain.gain.setValueAtTime = (value, when) => { record.weights.push({ value, when }); return setValue(value, when); };
      const connect = gain.connect.bind(gain);
      gain.connect = (destination, ...args) => connect(destination === this.destination ? this.monitor : destination, ...args);
      records.gains.push(record);
      return gain;
    }
  };
  runButton.disabled = false;
  results.textContent = "Ready. Run checks to verify real playback, opening rest, gains, cancellation, and restart.";
}
const appUrl = new URL(new URLSearchParams(location.search).get("app") || "../index.html", location.href);
if (appUrl.origin !== location.origin) throw new Error("Browser checks require a same-origin app.");
frame.addEventListener("load", instrument, { once: true });
frame.src = appUrl.href;

runButton.addEventListener("click", async () => {
  runButton.disabled = true;
  const win = frame.contentWindow;
  const doc = frame.contentDocument;
  const element = (id) => doc.getElementById(id);
  const click = (id) => element(id).click();
  const phase = (value) => {
    element("phase").value = value;
    element("phase").dispatchEvent(new win.Event("input", { bubbles: true }));
  };
  const snapshot = () => JSON.stringify({
    phase: element("phase").value,
    shake: element("shake").getAttribute("aria-pressed"),
    arrow: element("vector-head").getAttribute("points"),
    g: element("g-percentage").textContent, f: element("f-percentage").textContent,
    notes: doc.querySelector(".notes").innerHTML,
  });
  const originalNotes = doc.querySelector(".notes").innerHTML;
  const rms = () => {
    const monitor = records.contexts[0].monitor;
    const samples = new Float32Array(monitor.fftSize);
    monitor.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
  };
  const pairStopped = (pair) => pair.every((record) => record.stops >= 1 && record.disconnected);
  async function play(expectedGains) {
    const before = snapshot();
    const index = records.sources.length;
    click("measure");
    await until(() => records.sources.length === index + 2 && records.sources.at(-1).starts.length === 1, "Playback pair did not start");
    const pair = records.sources.slice(index);
    const weights = records.gains.slice(index).map((record) => record.weights[0].value);
    assert(JSON.stringify(weights) === JSON.stringify(expectedGains), `Unexpected gains: ${weights}`);
    assert(snapshot() === before, "Measure changed the displayed state or author's notes");
    assert(pair[0].starts[0][0] === pair[1].starts[0][0], "Sources have different scheduled times");
    assert(pair.every((record) => record.starts[0][1] === 0 && record.source.loop === false), "Offset or looping incorrect");
    assert(pair[0].source.buffer.length === pair[1].source.buffer.length, "Decoded lengths differ");
    assert(pair.every((record) => record.source.buffer.numberOfChannels === 2), "Stereo channels lost");
    return { pair, weights, scheduledTime: pair[0].starts[0][0], decodedFrames: pair[0].source.buffer.length, decodedSampleRate: pair[0].source.buffer.sampleRate };
  }

  try {
    show();
    assert(doc.querySelectorAll("button").length === 3 && doc.querySelectorAll("input").length === 1, "App must have exactly four controls");
    let releaseLoad;
    const held = new Promise((resolve) => { releaseLoad = resolve; });
    const originalFetch = win.fetch.bind(win);
    win.fetch = async (...args) => {
      const response = await originalFetch(...args);
      if (String(args[0]).includes("-trimmed.wav")) await held;
      return response;
    };
    // Start during this real user gesture, then cancel before either fetch resolves.
    click("measure");
    assert(element("audio-status").textContent === "Loading audio…", "Cold Measure did not begin loading");
    click("refresh");
    releaseLoad();
    await until(() => records.decoded === 2, "WAV decoding did not complete");
    await sleep(50);
    assert(records.sources.length === 0, "A canceled load started stale playback");
    assert(element("audio-status").textContent === "", "A canceled load overwrote status");
    win.fetch = originalFetch;
    pass("Refresh cancels a real pending load; both WAVs decode and stay cached");

    const mixed = await play([.5, .5]);
    await sleep(750);
    const mixedRms = rms();
    assert(mixedRms > 1e-4, "50/50 output is unexpectedly silent");
    pass("50/50: both hands, identical scheduled start, offset zero, stereo, state unchanged", { gains: mixed.weights, outputRms: mixedRms, decodedFrames: mixed.decodedFrames, decodedSampleRate: mixed.decodedSampleRate });

    let previous = mixed;
    for (let count = 1; count <= 2; count++) {
      const restarted = await play([.5, .5]);
      assert(pairStopped(previous.pair), "Restart left old voices connected or playing");
      assert(restarted.scheduledTime > previous.scheduledTime, "Restart did not use a new beginning");
      await sleep(250);
      pass(`Measure restart ${count}: old pair stopped/disconnected, new pair at offset zero`);
      previous = restarted;
    }

    click("refresh");
    assert(pairStopped(previous.pair), "Refresh did not stop playback");
    click("shake");
    const treble = await play([1, 0]);
    await sleep(250);
    const restRms = rms();
    assert(restRms < 1e-8, "Right-hand opening rest was lost or the left hand leaked");
    await sleep(500);
    const trebleRms = rms();
    assert(trebleRms > 1e-4, "Right hand did not enter after its opening rest");
    pass("100% G: right hand only; opening rest is silent, then the right-hand attack sounds", { gains: treble.weights, openingRestRms: restRms, afterEntryRms: trebleRms });

    click("shake");
    assert(pairStopped(treble.pair), "Magic shake did not stop both voices");
    pass("Magic shake stops both active voices");
    click("shake");
    phase(4);
    const bass = await play([0, 1]);
    await sleep(250);
    const bassRms = rms();
    assert(bassRms > 1e-4, "Left hand did not sound near the beginning");
    pass("100% F: left hand only; left attack precedes the right-hand opening-rest boundary", { gains: bass.weights, earlyOutputRms: bassRms });
    phase(4);
    assert(pairStopped(bass.pair), "Slider adjustment did not stop both voices");
    pass("Phase input at the same setting still stops both voices");

    phase(1);
    const exactG = (1 + Math.cos(Math.PI / 4)) / 2;
    const fractional = await play([exactG, (1 - Math.cos(Math.PI / 4)) / 2]);
    pass("85.4% / 14.6% display uses unrounded linear audio weights", { gains: fractional.weights });
    click("refresh");
    assert(pairStopped(fractional.pair), "Refresh did not stop the fractional mix");
    assert(doc.querySelector(".notes").innerHTML === originalNotes, "Author notes changed");
    assert(element("phase").value === "0" && element("shake").getAttribute("aria-pressed") === "false", "Refresh did not restore initial settings");
    assert(records.decoded === 2, "Refresh discarded decoded buffers");
    pass("Refresh restores 0 / shake off / 50–50; author notes and decoded cache survive");

    const finalPlay = await play([.5, .5]);
    await until(() => element("audio-status").textContent === "Playback finished.", "Pair did not finish once", 28000);
    assert(finalPlay.pair.every((record) => record.starts.length === 1 && record.disconnected), "Playback looped or remained connected");
    pass("Complete 24.390431-second playback finishes once and disconnects both voices");
    click("refresh");
    results.textContent = JSON.stringify({ status: "passed", checks: checks.length, results: checks, contexts: records.contexts.length, decodedBuffers: records.decoded, listeningAssessment: "Output signal measured with an analyser; physical speaker/listening quality not assessed." }, null, 2);
  } catch (error) {
    click("refresh");
    results.textContent = JSON.stringify({ status: "failed", error: error.message, results: checks }, null, 2);
  }
});
