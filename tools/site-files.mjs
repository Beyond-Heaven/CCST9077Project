import { fileURLToPath } from "node:url";

export const PROJECT_ROOT = fileURLToPath(new URL("../", import.meta.url));

// Explicit release contents: original recordings and QA files stay in the repo.
export const SITE_FILES = Object.freeze([
  "index.html",
  "styles.css",
  "CLEF_CREDITS.md",
  "js/app.js",
  "js/controller.js",
  "js/quantum.mjs",
  "js/sphere.js",
  "js/audio.js",
  "js/audio-config.js",
  "assets/clefs/g-clef.svg",
  "assets/clefs/f-clef.svg",
  "assets/audio/bwv776-right-trimmed.wav",
  "assets/audio/bwv776-left-trimmed.wav",
]);
