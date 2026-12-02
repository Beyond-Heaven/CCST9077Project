import { stateFromSettings } from "./quantum.mjs";

// All four controls use this ordering. Audio never writes to the quantum state.
export function createController({ audio, render, onAudioStatus = () => {} }) {
  let state = stateFromSettings(0, false);
  let generation = 0;
  render(state, "initial");

  function dispatch(action) {
    if (!["phase", "shake", "refresh", "measure"].includes(action.type)) {
      throw new TypeError(`Unknown action: ${action.type}`);
    }
    const currentGeneration = ++generation;
    audio.stopAndReset(currentGeneration);
    onAudioStatus("");

    let { phaseStep, hadamardApplied } = state;
    if (action.type === "phase") phaseStep = action.phaseStep;
    if (action.type === "shake") hadamardApplied = !hadamardApplied;
    if (action.type === "refresh") {
      phaseStep = 0;
      hadamardApplied = false;
    }
    state = stateFromSettings(phaseStep, hadamardApplied);
    render(state, action.type);

    if (action.type === "measure") {
      const snapshot = Object.freeze({ ...state.probabilities });
      return audio.playFromBeginning(snapshot, currentGeneration, (status) => {
        if (currentGeneration === generation) onAudioStatus(status);
      });
    }
  }

  return { dispatch, getState: () => state };
}
