# Quantum Phase Lab · CCST9077Project

A small interactive web app for the HKU CCST9077 quantum-information course project. Explore phase and the Hadamard operation through a sphere visualization, predicted measurement probabilities, and two aligned piano voices from the author's Yamaha CLP-845 performance of Bach's *Invention No. 5 in E-flat major, BWV 776*.

The app uses ordinary HTML, CSS, and JavaScript modules. There is no framework, backend, runtime dependency, or package installation. The optional release build copies the static files into `dist/` without transforming the app or its audio. The author's **Explanation & Notes** appears below the controls.

## Interaction

| Control | Result |
| --- | --- |
| Phase φ | Select 0–2π in π/4 steps; retain the shake setting and stop playback. |
| Magic shake | Apply/undo Hadamard; stop playback. |
| Refresh | Restore phase 0, shake off, and 50/50; stop playback and retain decoded audio. |
| Measure | Restart both voices together at the predicted linear gains; retain phase, shake, arrow, and prediction. |

G-clef means the right-hand/treble recording and the top pole. F-clef means the left-hand/bass recording and the bottom pole. The two buffers start once from offset zero at the same scheduled time on one Web Audio clock. Full-precision probabilities set the gains; rounding is only for display. New actions cancel both active and pending playback.

The weighted music represents a probability distribution. A single quantum measurement yields one outcome; this mix is not a sampled measurement, and the percentages are not a claim about perceived loudness.

## Local development

Install Node.js **24 or newer** and Git. From this directory:

```sh
node tools/serve.mjs
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Edit the source and reload the browser. Use HTTP rather than opening `index.html` as a file, so module loading and audio fetches work. Stop the server with Ctrl+C. No `npm install` is needed.

If npm is available, the equivalent command is `npm run dev`. The app also works with another ordinary static HTTP server.

## Build and verify the release

```sh
node --test tests/*.test.mjs
node tools/build.mjs
node tools/check-build.mjs
node tools/serve.mjs --production --qa
```

Open [http://127.0.0.1:4174/ccst9077project/](http://127.0.0.1:4174/ccst9077project/). The preview serves **only the built output** at that prefix. It returns 404 for missing files rather than masking path errors with an HTML fallback. `--qa` additionally exposes local verification fixtures outside the production directory; they are never deployed.

- [Browser audio checks](http://127.0.0.1:4174/__checks/browser-audio.html?app=%2Fccst9077project%2F): click **Run browser checks**. Real audio will play. Checks cover 50/50, each isolated hand, the right-hand opening rest, two Measure restarts, cancellation, exact gains, unchanged state/notes, cache reuse, and non-looping completion.
- [Browser layout checks](http://127.0.0.1:4174/__checks/browser-layout.html?app=%2Fccst9077project%2F): checks 1280, 390, and 320 px layouts at 100% and 200% text size.
- Manually try the slider's Home, End, and arrow keys; two shakes should restore the state. Measure should leave the displayed state unchanged. Listen to the balance, timing, decay, and restart transients on your intended playback device.

Equivalent npm scripts are `npm test`, `npm run build`, `npm run check:build`, and `npm run preview:checks`. Use `npm run preview` for the production preview without QA routes. Change a port with `--port 4176` (with npm, append `-- --port 4176`).

The build outputs 14 files, approximately 8.25 MiB: HTML/CSS, six JavaScript modules, two clef SVGs, the two trimmed WAVs, clef credits, and `.nojekyll`. `dist/` is generated and ignored by Git. The originals, tests, verification reports, authoring tools, and other repository documents stay in the source repository but are not included in the website artifact. When adding a new production file, include it in `tools/site-files.mjs`.

`check-build.mjs` checks the release file list, verifies every copied file byte-for-byte, and resolves the HTML, CSS, imports, and audio URLs under **both `/ccst9077project/` and `/CCST9077Project/`**, with case-sensitive filenames even on Windows. All runtime URLs are relative; audio URLs are resolved against `import.meta.url`. No fixed domain, root-relative `/assets/` path, or bundler base setting is needed.

The 50 deterministic tests cover all 18 phase/shake settings, Hadamard parity and the y sign, full-precision probabilities, display rounding, endpoint identity, action ordering, preserved Measure state, audio cancellation, simultaneous starts, exact gains, failures/retries, buffer reuse, and the source/export WAV bytes. Browser checks measure the real output signal; they do not substitute for a listening review. See [verification/README.md](verification/README.md) and [release verification](verification/release.md) for recorded results.

## Publish to GitHub Pages

The release preparation is local. The commands below publish the repository; the configured workflow then deploys pushes to `main` once Pages is enabled.

### 1. Create the repository

On GitHub, create an **empty public repository** named **`CCST9077Project`** under **`Beyond-Heaven`** (the owner of this checkout's current remote). Do not initialize a README, `.gitignore`, or license on GitHub: this project already has Git history and its own files. If using a different owner, substitute that owner in the remote URL below.

### 2. Commit and push this checkout

Run these PowerShell commands from this project directory. The existing branch is `master`; the existing `origin` points to `Beyond-Heaven/src`, so update that remote rather than adding a second `origin`.

```powershell
git status --short
git add --all
git commit -m "Prepare GitHub Pages release"
git branch -m main
git remote set-url origin https://github.com/Beyond-Heaven/CCST9077Project.git
git remote -v
git push -u origin main
```

These commands retain the existing history, including `initial setup`. No force push is needed. Authenticate using GitHub's normal HTTPS credential flow when prompted. Do not commit `dist/`; the workflow builds it.

### 3. Set the repository's GitHub settings

| GitHub location | Setting |
| --- | --- |
| Repository visibility | **Public** |
| Settings → General → Default branch | **main** |
| Settings → Actions → General → Actions permissions | Enable Actions; **Allow all actions and reusable workflows** permits the GitHub-authored actions used here. An existing restrictive policy must allow `actions/checkout`, `actions/setup-node`, `actions/configure-pages`, `actions/upload-pages-artifact`, its nested `actions/upload-artifact` action, and `actions/deploy-pages`. |
| Settings → Pages → Build and deployment → Source | **GitHub Actions** |
| Settings → Pages → Custom domain | Leave empty for the default `github.io` URL. |
| Settings → Environments → github-pages | If deployment branch restrictions exist, allow **main**. The workflow names this environment. |

Keep the normal read-only default workflow permissions; the deployment job explicitly requests `pages: write` and `id-token: write`. No personal access token secret, `gh-pages` branch, or branch/folder publishing source is required. See GitHub's [publishing-source instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [custom Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

After enabling Pages, open **Actions → Deploy GitHub Pages → Run workflow → main → Run workflow**. This also handles an initial push whose deployment ran before Pages was enabled. Wait for **Test and build** and **Deploy** to succeed. Subsequent pushes to `main` run automatically. Pull requests targeting `main` run tests/build/path checks without deploying.

Open the exact URL displayed in **Settings → Pages** or the deployment environment. GitHub derives a project's URL from its repository name, normally `https://beyond-heaven.github.io/CCST9077Project/` for the requested name. The application is verified at the lowercase `/ccst9077project/` prefix too; relative paths support either capitalization, but GitHub determines the public route. See [GitHub Pages site types](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

After publication, run a brief smoke check on that actual URL: load the clefs, Measure at 50/50, shake at phase 0 for G-only, move to π for F-only, restart Measure twice, and confirm Refresh stops sound. The local checks cannot verify GitHub account settings or a live deployment before it exists.

### How deployment works

[`.github/workflows/pages.yml`](.github/workflows/pages.yml) uses Node 24 on an Ubuntu runner. It runs the tests, copies the static release into `dist/`, validates the output, uploads that directory as a Pages artifact, and deploys it using GitHub's official actions. Only the deployment job has Pages write permissions, and deployments are serialized. There is no package install or third-party build dependency.

## Files and authoring

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css` | Four native controls, visualization, predictions, authored notes, responsive theme, and footer credits. |
| `js/quantum.mjs` | Pure settings-to-state and probability calculations. |
| `js/controller.js`, `js/app.js` | Ordered action dispatch, rendering, native events, and announcements. |
| `js/sphere.js` | Fixed orthographic projection and state-vector drawing. |
| `js/audio.js`, `js/audio-config.js` | Synchronized two-track playback, cancellation, caching, linear gains, and relative asset URLs. |
| `tools/build.mjs`, `tools/site-files.mjs` | Static release packaging. |
| `tools/check-build.mjs`, `tools/serve.mjs` | Asset/path validation and local HTTP development/preview. |
| `tests/`, `verification/` | Deterministic tests, browser fixtures, audio provenance, and results. |
| `AGENTS.md` | Detailed interaction, design, and accessibility contract. |

Edit the authored text in the **Explanation & Notes** article in `index.html`. The `TODO_AUTHOR_ANALYSIS`, `TODO_AUTHOR_COMMENTS`, and `TODO_AUTHOR_EXPLANATIONS` comments remain as insertion markers. The section supports paragraphs, headings, lists, links, and native MathML. Control actions update only workspace elements and never replace the article.

## Audio provenance and credits

**Composition:** Johann Sebastian Bach, *Invention No. 5 in E-flat major, BWV 776*. **Recording:** the project author's own aligned right-hand and left-hand performances on a Yamaha CLP-845; no third-party recording or synthesized substitute is used.

| Voice | Original source | App asset |
| --- | --- | --- |
| G-clef / treble / right hand | `assets/audio/BWV776_Right.WAV` | `assets/audio/bwv776-right-trimmed.wav` |
| F-clef / bass / left hand | `assets/audio/BWV776_Left.WAV` | `assets/audio/bwv776-left-trimmed.wav` |

Both exports use the same zero-based, end-exclusive sample range **[63,316, 1,138,934)** at 44,100 Hz: **1.435736961–25.826167800 seconds**. Each contains **1,075,618 stereo frames** and lasts **24.390430839 seconds**. The first nonzero left-hand frame is at 0.050000 seconds; the right hand begins at 0.532448980 seconds. Their **21,276-frame / 0.482448980-second** separation is unchanged.

The files preserve stereo 16-bit PCM, sample rate, original dynamics, and relative levels. No normalization, independent trimming, fades, or resampling were applied. Both reference gains and the master gain remain 1. The browser may decode both buffers to its device sample rate on the common clock.

`python tools/trim_audio.py` reproduces the exports using only Python's standard library. [verification/audio-trim.json](verification/audio-trim.json) records boundaries and SHA-256 hashes. The optional `tools/inspect_audio.py` waveform helper requires NumPy and Matplotlib; neither is needed for development, tests, build, or deployment.

## Clef artwork and licensing

| Asset | Creator and source | Selected license |
| --- | --- | --- |
| `assets/clefs/g-clef.svg` | [GClef.svg](https://commons.wikimedia.org/wiki/File:GClef.svg) by [っ](https://commons.wikimedia.org/wiki/User:%E3%81%A3) | Public domain (PD-ineligible on Commons) |
| `assets/clefs/f-clef.svg` | [FClef.svg](https://commons.wikimedia.org/wiki/File:FClef.svg) by [っ](https://commons.wikimedia.org/wiki/User:%E3%81%A3) | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |

The original transparent SVG bytes, proportions, paths, and bass-clef dots are unchanged. The app adjusts presentation color with CSS alpha masks, for example:

```css
.clef {
  background-color: currentColor;
  mask-mode: alpha;
  mask-repeat: no-repeat;
  mask-position: center;
  mask-size: contain;
}
.clef--g { mask-image: url("./assets/clefs/g-clef.svg"); }
.clef--f { mask-image: url("./assets/clefs/f-clef.svg"); }
```

The stylesheet also includes the corresponding WebKit mask properties. Preserve the linked footer attribution and [CLEF_CREDITS.md](CLEF_CREDITS.md) when distributing the site. No creator endorsement is implied. These clef licenses apply to those assets; a project-wide license for the author's code, text, and recordings has not been selected.
