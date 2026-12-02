// Author's aligned CLP-845 performance; both assets use the same source sample range.
// Keep the right-hand opening rest. See verification/audio-trim.json for provenance.
export const AUDIO_TRACKS = Object.freeze({
  gClef: new URL("../assets/audio/bwv776-right-trimmed.wav", import.meta.url),
  fClef: new URL("../assets/audio/bwv776-left-trimmed.wav", import.meta.url),
});

// Fixed calibration only. Prediction probabilities remain the linear mix weights.
export const AUDIO_REFERENCE_GAINS = Object.freeze({ gClef: 1, fClef: 1 });
export const AUDIO_MASTER_GAIN = 1;
