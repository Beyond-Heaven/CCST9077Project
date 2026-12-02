# GitHub Pages release preparation

Checked locally on **3 December 2026**, using Node **24.22.3** on Windows and the Codex in-app Chromium browser. Target repository: **CCST9077Project**. No repository was created, no Git remote or branch was changed, and nothing was pushed or deployed.

## Release changes

- Retained the existing plain HTML/CSS/ES-module app. No framework migration or dependency install.
- Added a dependency-free static build, explicit deployment file list, output/path verification, and a loopback development/production preview server.
- Added a GitHub Actions workflow for tests, build, artifact upload, and Pages deployment from `main`. Pull requests build and test without deploying.
- Added README development, verification, publishing, and credit instructions. Generated output is ignored by Git.
- Adapted the existing browser fixtures to test a same-origin production URL. They are served only by the optional local QA route, outside `dist/`.
- Kept `index.html`, `styles.css`, all six app modules, the authored prose, and every audio/clef asset unchanged.

## Checks performed

| Check | Result |
| --- | --- |
| `node --test tests/*.test.mjs` | **50/50 passed**: quantum model, controller behavior, audio cancellation/scheduling/gains, source/export bytes and timing. |
| `node tools/build.mjs` | Passed, including a repeat build replacing an existing `dist/`. **14 files**, approximately **8.25 MiB**. |
| `node tools/check-build.mjs` | Passed. All 13 copied files are byte-identical to the source files; `.nojekyll` is present. The output contains no unexpected files or symbolic links. |
| Lowercase project prefix | All **14 relative references** resolve under `/ccst9077project/`, using exact filename case. |
| Repository-name prefix | All **14 relative references** also resolve under `/CCST9077Project/`. |
| Production HTTP | All 14 deployment files returned 200 with appropriate MIME types and bytes equal to `dist/`, at `http://127.0.0.1:4176/ccst9077project/`. |
| Missing/incorrect paths | Root-relative asset URL, missing JS, original untrimmed WAV, and test fixture URL within the production prefix all returned 404. |
| Production browser audio | **11/11 passed** using the built app and actual WAVs at the lowercase prefix; details below. |
| Responsive layout | **6/6 passed**: 1280, 390, and 320 px at both 100% and 200% text size. No horizontal overflow or overflowing labels; all four controls at least 44 px high. |
| Native keyboard controls | End retained the 2π endpoint; shake there produced 100% G. Home then ArrowRight selected π/4 with shake retained and 85.4%/14.6%. Refresh restored 0/shake-off/50–50. |
| Visible UI | Four controls, Visualization heading, visible clef artwork, and the author's Explanation & Notes retained. |

## Real browser audio results

The production fixture used one real AudioContext and decoded two buffers. The 44.1 kHz stereo WAVs were decoded to equal **1,170,740-frame** buffers on the browser's **48 kHz** device clock. Stored WAVs remain **1,075,618 frames each**, with the unchanged **21,276-frame / 0.482448980-second** right-hand entry separation.

| Browser case | Observed result |
| --- | --- |
| Refresh during loading | Pending request cancelled; no stale start; both buffers stayed cached. |
| 50/50 | Gains 0.5/0.5, identical scheduled time, both offsets zero, stereo, displayed state unchanged; output RMS 0.0250962. |
| Measure restart 1 | Previous pair stopped/disconnected; new pair started at offset zero together. |
| Measure restart 2 | Previous pair stopped/disconnected; new pair started at offset zero together. |
| 100% G | Gains 1/0; RMS exactly 0 during the right-hand opening rest, then 0.0205293 after entry. |
| Magic shake | Both active voices stopped. |
| 100% F | Gains 0/1; left-hand output RMS 0.0660661 before the right-hand entry. |
| Phase input at unchanged setting | Both voices stopped. |
| Fractional balance | Display 85.4%/14.6%; actual gains **0.8535533905932737 / 0.1464466094067262**. |
| Refresh | Restored 0/shake-off/50–50; author notes and decoded cache survived. |
| Complete playback | Both voices finished once after 24.390431 seconds and disconnected; no looping. |

The app tab had no captured console errors. The two embedded QA tabs each logged a `MutationObserver.observe` node-type error without a source URL from the browser environment; no app/fixture source uses MutationObserver, and all fixture results completed successfully.

## Remaining verification

The GitHub Actions upload/deploy jobs and account settings can only be verified after publishing. Current official action versions/inputs and GitHub Pages settings were checked against GitHub's documentation. Follow the exact commands and settings in [README.md](../README.md), then smoke-test the URL shown by GitHub Pages.

The browser audio checks measured the output signal and scheduling; physical speaker/headphone listening quality was not assessed. No new claims are made about physical touch devices or OS-level reduced-motion settings. The local preview server used for verification is stopped after the checks.
