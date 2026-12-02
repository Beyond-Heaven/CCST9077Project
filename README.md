# Quantum Phase Lab · CCST9077

A small static HTML/CSS/JavaScript app implementing the interaction model in `AGENTS.md`. No dependencies, backend, account, or build step are needed. The author's aligned Yamaha CLP-845 recordings of Bach's Invention No. 5 in E-flat major, BWV 776, are integrated. The author's notes remain to be supplied.

## Run locally

Serve this directory over HTTP, so the browser can load JavaScript modules. With Python installed:

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/ in a browser. To host later, upload `index.html`, `styles.css`, `js/`, `assets/`, and `CLEF_CREDITS.md` together, retaining their relative paths. Deployment has not been performed.

## Checks

With Node.js 20 or newer:

```sh
node --test tests/*.test.mjs
```

The tests cover all 18 settings, Hadamard parity and the y sign, exact probabilities and display rounding, invalid settings, endpoint identity, projection, action ordering, immutable Measure state, audio cancellation during loading/decoding/resume, simultaneous starts, exact gains, retries, buffer reuse, and byte-exact audio exports. Unit audio tests use a fake audio context and controllable promises.

For the real browser audio check, serve the repo and open `http://127.0.0.1:4173/tests/browser-audio.html`. Click **Run browser checks**. This plays the actual assets, checks the app's audio graph, and measures the output signal with an analyser. It covers 50/50, each isolated hand, the right-hand opening rest, two restarts, cancellation, full-precision gains, unchanged state/notes, cache reuse, and completion without looping. See `verification/README.md` for results and the distinction between signal checks and listening.

## Files

- `index.html`: four native controls, sphere, prediction, author placeholders, and linked clef credits.
- `styles.css`: responsive dark theme, shared SVG masks, keyboard focus, and reduced motion.
- `js/quantum.mjs`: pure phase/state/probability calculations.
- `js/controller.js`: a shared action dispatcher; stop, update, recompute, render, then optionally play.
- `js/sphere.js`: fixed orthographic projection and sphere rendering.
- `js/audio.js`: paired Web Audio buffer playback, cache, gains, and cancellation.
- `js/audio-config.js`: replaceable track URLs and fixed calibration.
- `js/app.js`: DOM rendering, native events, and polite announcements.
- `tests/`: deterministic model, controller, and audio checks.

## Integrated recordings

The author-supplied source files remain unchanged at `assets/audio/BWV776_Right.WAV` and `assets/audio/BWV776_Left.WAV`. Both were inspected on one timeline and trimmed to the same sample range: **[63,316, 1,138,934)** at 44,100 Hz, or **1.435736961–25.826167800 seconds**. Each export contains **1,075,618 stereo sample frames**, lasting **24.390430839 seconds**. All nonzero source samples are retained, with 50 ms of original silence before the left-hand attack and 100 ms after the final nonzero tail sample.

The app's relative URLs in `js/audio-config.js` map the right hand to G-clef/treble and the left hand to F-clef/bass:

```js
export const AUDIO_TRACKS = Object.freeze({
  gClef: new URL("../assets/audio/bwv776-right-trimmed.wav", import.meta.url),
  fClef: new URL("../assets/audio/bwv776-left-trimmed.wav", import.meta.url),
});
```

The first nonzero left-hand frame occurs at 0.050000 seconds in the exports; the right hand enters at 0.532448980 seconds. Their **21,276-frame / 0.482448980-second** separation is unchanged from the sources, consistent with the author's approximate 0.47-second cross-check. No normalization, fades, channel conversion, or resampling was applied to the WAVs. Both retain stereo, 44.1 kHz, 16-bit PCM and the original relative levels.

Both buffers start at offset zero on the same audio clock and play once. Gains use the unrounded probabilities directly; both fixed reference gains and the shared master gain are 1. At a zero probability that voice is silent. The browser may decode to its audio device's sample rate; this does not alter the stored assets or their shared timing.

Every control action invalidates pending starts and stops existing sources. Measure restarts the pair and preserves the phase, shake, sphere, and prediction. Refresh resets settings without discarding decoded buffers. The module still supports a missing-audio configuration and refuses a one-track mixture if either file is missing or fails.

To reproduce the exact exports, run `python tools/trim_audio.py` (standard library only). `verification/audio-trim.json` records sample boundaries, attack timing, and SHA-256 hashes. `tools/inspect_audio.py` optionally regenerates the shared waveform plot and analysis; only this inspection helper needs NumPy and Matplotlib, not the app or its tests.

The weighted audio represents predicted probabilities; one actual quantum measurement produces one outcome. The mix is not a sampled measurement and its percentages do not imply exact perceived loudness.

## Add the author's notes

Replace the neutral placeholder in the `Analysis & Notes` article in `index.html`. The comments `TODO_AUTHOR_ANALYSIS`, `TODO_AUTHOR_COMMENTS`, and `TODO_AUTHOR_EXPLANATIONS` mark insertion points. The article supports normal HTML prose, headings, lists, links, and native MathML; no equation-rendering library is required. Controls update only specific workspace elements and never replace the article.

## Selected clef assets

The original vector versions of the two clefs selected by the author are preserved:

- assets/clefs/g-clef.svg: G-clef / treble voice / top pole.
- assets/clefs/f-clef.svg: F-clef / bass voice / bottom pole.
- CLEF_CREDITS.md: source, licence conditions and a ready-to-use credit.
- AGENTS.md: the updated application design brief.

The SVG files already have transparent backgrounds and scale without pixelation. The uploaded PNGs were transparent too. No image tracing or background removal was needed.

The original files use black paths. Use a CSS alpha mask to display a light-coloured clef on the app's dark panels while keeping the source SVG unchanged. This example assumes the stylesheet is at the project root:

~~~css
.clef {
  display: inline-block;
  flex: 0 0 auto;
  vertical-align: middle;
  background-color: currentColor;
  mask-repeat: no-repeat;
  mask-position: center;
  mask-size: contain;
  mask-mode: alpha;
  -webkit-mask-repeat: no-repeat;
  -webkit-mask-position: center;
  -webkit-mask-size: contain;
}

.clef--g {
  width: 1.1rem;
  aspect-ratio: 15.186 / 40.768;
  mask-image: url("./assets/clefs/g-clef.svg");
  -webkit-mask-image: url("./assets/clefs/g-clef.svg");
}

.clef--f {
  width: 1.65rem;
  aspect-ratio: 18 / 20;
  mask-image: url("./assets/clefs/f-clef.svg");
  -webkit-mask-image: url("./assets/clefs/f-clef.svg");
}

.prediction {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: #F5F6FF;
}
~~~

Example prediction markup:

~~~html
<span class="prediction">
  <span>85.4%</span>
  <span class="clef clef--g" role="img" aria-label="G-clef, treble voice"></span>
  <span>, 14.6%</span>
  <span class="clef clef--f" role="img" aria-label="F-clef, bass voice"></span>
</span>
~~~

The percentages above are an example; the actual app must use its calculated values. Adjust icon sizes to the surrounding layout without stretching or clipping their shapes. On a light background, ordinary img elements using these SVGs will display the original black artwork.

For inline SVG use, the originals have intrinsic width/height but no viewBox. Add a matching viewBox if needed, preserve the original path geometry and transforms, and record the adaptation in the credit. CSS masks avoid needing that source-file change.

Keep the F-clef's linked attribution in the implemented site. See CLEF_CREDITS.md.

