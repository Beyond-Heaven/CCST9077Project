# Local implementation and audio verification

Original implementation verified on 2 December 2026. For the production build and GitHub Pages preparation checked on 3 December 2026, see [release.md](release.md). All work remains local; no public or private deployment was created.

## Shared trim and assets

The author supplied aligned stereo Yamaha CLP-845 WAV recordings of Bach's *Invention No. 5 in E-flat major, BWV 776*. The originals remain unchanged.

| Outcome | Hand | Original | App asset |
| --- | --- | --- | --- |
| G-clef / treble | Right | `assets/audio/BWV776_Right.WAV` | `assets/audio/bwv776-right-trimmed.wav` |
| F-clef / bass | Left | `assets/audio/BWV776_Left.WAV` | `assets/audio/bwv776-left-trimmed.wav` |

Both exports use the same zero-based, end-exclusive source interval **[63,316, 1,138,934)**. At 44,100 Hz, that is **1.435736961 to 25.826167800 seconds**. Each contains **1,075,618 stereo sample frames** (2,151,236 individual channel samples) and lasts **24.390430839 seconds**.

The joint waveform inspection found the first nonzero left-hand sample at original frame 65,521 (1.485736961 s) and the first right-hand sample at frame 86,797 (1.968185941 s). The difference is **21,276 frames / 0.482448980 s**, consistent with the author's approximate 0.47-second entry check. After the common trim, their first nonzero samples occur at **0.050000000 s** and **0.532448980 s**, respectively. The separation is unchanged, sample for sample.

The left-hand recording has the later final nonzero sample, at 25.726145125 s; the right-hand tail ends at 24.903151927 s. The cut retains 50 ms before the left-hand attack and 100 ms after the last nonzero sample in either hand. This conservative boundary keeps even the quietest quantized tail samples. The discarded portions of both source files contain only digital zeros.

The exported PCM data are byte-for-byte slices of the source PCM. There was no normalization, fade, time shift, resampling, compression, channel conversion, or gain adjustment. Stereo channels, 44.1 kHz sample rate, 16-bit PCM, dynamics, and relative levels are preserved. The app's reference and master gains remain 1.

- `audio-source-waveforms.png`: the two source waveforms, attack detail, tail detail, and shared trim markers.
- `audio-source-analysis.json`: source lengths, peaks, threshold crossings, and tail RMS measurements.
- `audio-trim.json`: exact cut boundaries, attack positions, source/export hashes, and verification results.
- `tools/trim_audio.py`: reproducible, standard-library-only export and byte verification.
- `tools/inspect_audio.py`: optional NumPy/Matplotlib waveform inspection helper.

## Checks performed

`node --test tests/*.test.mjs` passed **50 tests**. They cover all 18 phase/shake settings, vector norms and y signs, Hadamard parity, full-precision probabilities, complementary display rounding, invalid indices, distinct slider endpoints, projection, action ordering, preserved Measure state, pending audio cancellation, simultaneous offset-zero starts, exact linear gains, cache reuse, failure handling, and source/export byte equality.

The actual app was also exercised in the Codex in-app Chromium browser with a real AudioContext and the production WAV assets. The optional local page `tests/browser-audio.html` passed **11 checks**. `browser-audio-results.json` records the observed results.

| Browser check | Result |
| --- | --- |
| 50% G / 50% F | Both stereo recordings started on the same scheduled audio time, at offset zero, with gains 0.5 / 0.5. Output signal was present. |
| 100% G / 0% F | Gains 1 / 0. Output was zero during the right-hand opening rest, then nonzero after the right-hand entry. |
| 0% G / 100% F | Gains 0 / 1. Left-hand output was present before the right-hand entry boundary. |
| Two consecutive Measure restarts | Each old pair stopped and disconnected; each new pair started together from offset zero. |
| Cancellation during real loading | Refresh invalidated the pending request; neither source started after decoding completed. |
| Active playback cancellation | Magic shake, phase input (including an unchanged setting), and Refresh stopped both voices. |
| Fractional mix | Actual scheduled gains were 0.8535533905932737 / 0.1464466094067262 for the displayed 85.4% / 14.6%. |
| State and notes | Measure preserved phase, shake, arrow, predictions, and the notes article. Refresh restored phase 0 / shake off / 50–50 and retained the audio cache. |
| Full-length playback | Both tracks finished once and disconnected, with no looping. |

Only one AudioContext was created and only two buffers were decoded across the sequence. The device context ran at 48 kHz, so the browser decoded both WAVs to equal 1,170,740-frame playback buffers. The stored WAVs remain 44.1 kHz and 1,075,618 frames each.

Desktop and phone layouts were inspected at 1280, 390, and 320 CSS pixels. A separate layout fixture (`tests/browser-layout.html`) checked all three widths at both 100% and 200% text size. All six cases fit without horizontal overflow or overflowing control labels, and all four control targets were at least 44 pixels high. The enlarged-text check identified and prompted a fix to the wrapping of prediction values and buttons. Native slider Home, End, ArrowRight, and Tab navigation were exercised; End retained step 8 and the 2π label, and visible keyboard focus moved to Magic shake. The source includes the reduced-motion override; OS-level reduced-motion and physical touch-device behavior were not separately exercised.

## Limits and review

The audio browser checks measured the real output signal and verified scheduling/gains; they were **not a listening assessment of physical speakers or headphones**. A final listening review of balance, musical alignment, piano decay, and restart transients remains for the author. No alternate recordings or generated music were used.

At the original audio verification, the notes area contained the requested neutral placeholder and the three author TODO comments. The author has since supplied the Explanation & Notes text; the release checks confirm it survives Measure and Refresh. The selected clef SVG bytes and proportions are unchanged, and their linked attribution is in the footer.

## Files implemented or updated

- App: `index.html`, `styles.css`, `js/quantum.mjs`, `js/sphere.js`, `js/controller.js`, `js/app.js`, `js/audio.js`, `js/audio-config.js`.
- Test configuration and fixtures: `package.json`, `tests/quantum.test.mjs`, `tests/controller.test.mjs`, `tests/audio.test.mjs`, `tests/audio-assets.test.mjs`, `tests/browser-audio.html`, `tests/browser-audio.mjs`, `tests/browser-layout.html`.
- Audio: the two new trimmed WAV assets above, the two preparation/inspection scripts, and this verification directory.
- Documentation: `README.md`, `CLEF_CREDITS.md`.

To review locally, run `python -m http.server 4173 --bind 127.0.0.1` from the repository and open `http://127.0.0.1:4173/`. Browser fixtures are at `/tests/browser-audio.html` and `/tests/browser-layout.html` on the same server. The app requires no package installation or build. Any temporary preview servers used for this verification have been stopped.
