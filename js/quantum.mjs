// The slider describes preparation before the optional Hadamard operation.
export const PHASE_LABELS = Object.freeze([
  "0", "π/4", "π/2", "3π/4", "π", "5π/4", "3π/2", "7π/4", "2π",
]);

export const PHASE_WORDS = Object.freeze([
  "0 radians", "pi over four radians", "pi over two radians",
  "three pi over four radians", "pi radians", "five pi over four radians",
  "three pi over two radians", "seven pi over four radians", "two pi radians",
]);

function checkVector({ x, y, z }) {
  if (![x, y, z].every(Number.isFinite)) {
    throw new TypeError("Bloch coordinates must be finite numbers.");
  }
}

export function applyHadamard(bloch) {
  checkVector(bloch);
  return { x: bloch.z, y: -bloch.y, z: bloch.x };
}

export function predictOutcomes(bloch) {
  checkVector(bloch);
  if (Math.abs(bloch.z) > 1 + 1e-12) {
    throw new RangeError("The z coordinate must lie between -1 and 1.");
  }
  const clamp = (probability) => Math.min(1, Math.max(0, probability));
  return {
    gClef: clamp((1 + bloch.z) / 2),
    fClef: clamp((1 - bloch.z) / 2),
  };
}

export function stateFromSettings(phaseStep, hadamardApplied) {
  if (!Number.isInteger(phaseStep) || phaseStep < 0 || phaseStep > 8) {
    throw new RangeError("phaseStep must be an integer from 0 through 8.");
  }
  if (typeof hadamardApplied !== "boolean") {
    throw new TypeError("hadamardApplied must be a boolean.");
  }
  const phase = phaseStep * Math.PI / 4;
  const prepared = { x: Math.cos(phase), y: Math.sin(phase), z: 0 };
  const bloch = Object.freeze(hadamardApplied ? applyHadamard(prepared) : prepared);
  return Object.freeze({
    phaseStep, hadamardApplied, phase, bloch,
    probabilities: Object.freeze(predictOutcomes(bloch)),
  });
}

export function displayPercentages({ gClef }) {
  const gTenths = Math.round(gClef * 1000);
  return { gClef: gTenths / 10, fClef: (1000 - gTenths) / 10 };
}

export function describePrediction(probabilities) {
  const displayed = displayPercentages(probabilities);
  return `Treble voice: ${displayed.gClef} percent. Bass voice: ${displayed.fClef} percent.`;
}
