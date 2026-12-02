import { PHASE_LABELS, PHASE_WORDS, describePrediction, displayPercentages } from "./quantum.mjs";
import { createController } from "./controller.js";
import { createAudioPlayer } from "./audio.js";
import { createSphere } from "./sphere.js";

const element = (id) => document.getElementById(id);
const phaseInput = element("phase");
const shakeButton = element("shake");
const sphere = createSphere(element("sphere"));
let latestDescription = "";

const controller = createController({
  audio: createAudioPlayer(),
  render(state, action) {
    const displayed = displayPercentages(state.probabilities);
    const prediction = describePrediction(state.probabilities);
    const shakeStatus = state.hadamardApplied ? "Shake on" : "Shake off";
    phaseInput.value = state.phaseStep;
    phaseInput.setAttribute("aria-valuetext", PHASE_WORDS[state.phaseStep]);
    phaseInput.style.setProperty("--phase-fill", `${state.phaseStep / 8 * 100}%`);
    element("phase-value").textContent = PHASE_LABELS[state.phaseStep];
    shakeButton.setAttribute("aria-pressed", String(state.hadamardApplied));
    element("shake-status").textContent = shakeStatus;
    element("shake-status").classList.toggle("is-active", state.hadamardApplied);
    element("g-percentage").textContent = `${displayed.gClef}%`;
    element("f-percentage").textContent = `${displayed.fClef}%`;
    element("g-balance").style.width = `${state.probabilities.gClef * 100}%`;
    element("prediction-description").textContent = prediction;
    sphere.render(state.bloch, prediction);
    latestDescription = `Phase ${PHASE_WORDS[state.phaseStep]}. ${shakeStatus}. ${prediction}`;
    if (action !== "initial") element("action-announcement").textContent = latestDescription;
  },
  onAudioStatus(status) {
    element("audio-status").textContent = status;
    if (status) element("action-announcement").textContent = `${latestDescription} ${status}`;
  },
});

const selectPhase = () => controller.dispatch({ type: "phase", phaseStep: phaseInput.valueAsNumber });
phaseInput.addEventListener("input", selectPhase);
// Cancel at the beginning of a gesture, including gestures at an unchanged endpoint.
// Native range input behavior handles the actual pointer and keyboard adjustment.
phaseInput.addEventListener("pointerdown", selectPhase, { passive: true });
phaseInput.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) selectPhase();
});
shakeButton.addEventListener("click", () => controller.dispatch({ type: "shake" }));
element("refresh").addEventListener("click", () => controller.dispatch({ type: "refresh" }));
element("measure").addEventListener("click", () => controller.dispatch({ type: "measure" }));

// Navigating away also cancels scheduled playback, without clearing the buffer cache.
window.addEventListener("pagehide", () => controller.dispatch({ type: "phase", phaseStep: controller.getState().phaseStep }));
