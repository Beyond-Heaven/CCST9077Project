import { AUDIO_TRACKS, AUDIO_REFERENCE_GAINS, AUDIO_MASTER_GAIN } from "./audio-config.js";

const VOICES = ["gClef", "fClef"];

async function fetchAudio(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Audio request failed: ${response.status}`);
  return response.arrayBuffer();
}

export function createAudioPlayer({
  tracks = AUDIO_TRACKS,
  referenceGains = AUDIO_REFERENCE_GAINS,
  masterGain = AUDIO_MASTER_GAIN,
  createContext = () => new globalThis.AudioContext(),
  fetchArrayBuffer = fetchAudio,
} = {}) {
  let context;
  let buffersPromise;
  let activeGeneration = 0;
  let playback = null;

  function silence(session) {
    if (!session) return;
    session.stopped = true;
    for (const { source, gain } of session.voices) {
      source.onended = null;
      // A finished or not-yet-started source may reject stop(); disconnection
      // still guarantees silence. Source nodes are never reused or resumed.
      try { source.stop(); } catch { /* Already stopped or never started. */ }
      source.disconnect();
      gain.disconnect();
    }
  }

  function stopAndReset(generation = activeGeneration + 1) {
    activeGeneration = generation;
    const previous = playback;
    playback = null;
    silence(previous);
  }

  function loadBuffers() {
    if (!buffersPromise) {
      buffersPromise = Promise.all(VOICES.map(async (voice) => {
        const bytes = await fetchArrayBuffer(tracks[voice]);
        return context.decodeAudioData(bytes);
      })).catch((error) => {
        buffersPromise = undefined;
        throw error;
      });
    }
    return buffersPromise;
  }

  async function playFromBeginning(probabilities, generation, onStatus = () => {}) {
    const isCurrent = () => generation === activeGeneration;
    const report = (status) => { if (isCurrent()) onStatus(status); };
    if (!isCurrent()) return;
    if (!tracks.gClef && !tracks.fClef) {
      report("Audio will be added later.");
      return;
    }
    if (!tracks.gClef || !tracks.fClef) {
      report("Both audio tracks are needed.");
      return;
    }

    let session;
    try {
      for (const voice of VOICES) {
        if (!Number.isFinite(probabilities[voice]) || probabilities[voice] < 0 || probabilities[voice] > 1) {
          throw new RangeError("Invalid audio probability.");
        }
      }
      context ??= createContext();
      // Call resume synchronously during the user's click, before awaiting I/O.
      const resumed = context.state === "suspended" ? context.resume() : Promise.resolve();
      report("Loading audio…");
      const [, buffers] = await Promise.all([resumed, loadBuffers()]);
      if (!isCurrent()) return;
      if (context.state !== "running") throw new Error("Audio context is not running.");

      session = { voices: [], ended: 0, stopped: false };
      playback = session;
      const startTime = context.currentTime + 0.025;
      for (const [index, voice] of VOICES.entries()) {
        const source = context.createBufferSource();
        const gain = context.createGain();
        session.voices.push({ source, gain });
        source.buffer = buffers[index];
        source.loop = false;
        gain.gain.setValueAtTime(probabilities[voice] * referenceGains[voice] * masterGain, startTime);
        source.connect(gain);
        gain.connect(context.destination);
        source.onended = () => {
          if (!isCurrent() || playback !== session || session.stopped) return;
          source.disconnect();
          gain.disconnect();
          if (++session.ended === VOICES.length) {
            playback = null;
            report("Playback finished.");
          }
        };
      }
      // One shared audio clock, original leading silence, no looping or trimming.
      for (const { source } of session.voices) source.start(startTime, 0);
      report("Playing audio.");
    } catch {
      if (session) {
        silence(session);
        if (playback === session) playback = null;
      }
      report("Audio could not be played. Please try again.");
    }
  }

  return { stopAndReset, playFromBeginning };
}
