# AGENTS.md — CCST9077 Quantum Phase and Music App

## Purpose and current scope

Build a small static web app for an HKU CCST9077 quantum-information course project. Use HTML, CSS and JavaScript, with a Bloch sphere, four controls, a live prediction of measurement outcomes, and space for the author's future text.

The author will supply the explanatory text and two audio tracks later. Prepare the audio interface and behaviour specified below; do not find recordings, compose music or invent explanatory content. This document is an implementation brief, not a request to build or publish the site now.

Use ordinary static hosting-compatible files and relative asset paths. No backend, accounts, database, CMS or compulsory build pipeline is needed. Public deployment requires the user's approval.

## Authoritative interaction model

There are exactly four interactive controls:

| Control | Effect on the displayed state | Audio behaviour |
| --- | --- | --- |
| Phase bar | Select a phase in steps of π/4, retaining the current shake setting | Stop all playback |
| Magic shake | Apply Hadamard once; a second click at the same phase undoes the first | Stop all playback |
| Refresh | Set phase to 0 and clear the shake | Stop all playback |
| Measure | Keep the phase, shake setting and Bloch state unchanged | Stop existing playback, then play both voices from the beginning using the predicted balance |

Recompute and render the prediction after every action, including Measure and a Refresh that leaves the settings unchanged.

**The user confirmed that Measure plays both voices according to the predicted percentages and leaves the state unchanged.** This replaces the earlier single-outcome collapse design. Do not sample a random outcome, collapse the arrow, restore the phase bar, clear the shake, or add a separate preparation action when Measure is clicked.

The audio is a representation of predicted measurement probabilities. One actual measurement yields one outcome; playing two voices at weighted volumes is not itself a single quantum measurement. Keep that distinction correct in any later explanation, using plain course-level language.

## Language and notation

Keep the visible interface within the course concepts requested by the user: phase, the sphere, the shake/Hadamard operation, measurement, prediction and percentages.

Use short labels such as **Phase φ**, **Magic shake**, **Refresh**, **Measure**, and **Predicted outcomes**. A small **Shake on** / **Shake off** status and the hint **Click again to undo the shake** are sufficient.

Do not put implementation terms, matrices, Bloch coordinates, eigenvalues, basis selectors or technical derivations into the default interface. The mathematics later in this file is for implementing and checking the behaviour. It is not page copy.

Use pictures of the musical clefs in place of the two state symbols:

| Picture | Internal meaning | Accessible name |
| --- | --- | --- |
| G-clef / treble clef | Outcome 0; top of sphere; treble voice | G-clef, treble voice |
| F-clef / bass clef | Outcome 1; bottom of sphere; bass voice | F-clef, bass voice |

Do not display Dirac notation in the controls, prediction, sphere labels, tooltips or default notes. The author's later supplied text may introduce its own notation.

Use actual clef image assets, preferably local SVGs, and reuse the same assets in the prediction and sphere. A generic music note, text such as "{G-clef}", or a platform-dependent emoji is not the finished design. Use accurate notation artwork with known permission to use it; do not depend on a remote icon service.

## Selected clef assets and reuse

Use the supplied assets in assets/clefs/g-clef.svg and assets/clefs/f-clef.svg. They are the Wikimedia SVG originals matching the author's two uploaded symbols, not font glyphs or newly traced approximations.

The uploaded PNGs already contain transparency; their apparent white background belongs to the viewer. The SVG assets also have no background rectangle. Preserve that transparency and the original proportions.

| Asset | Wikimedia source | Creator | Reuse basis |
| --- | --- | --- | --- |
| assets/clefs/g-clef.svg | [GClef.svg](https://commons.wikimedia.org/wiki/File:GClef.svg) | [っ](https://commons.wikimedia.org/wiki/User:%E3%81%A3) | Listed as public domain (PD-ineligible) |
| assets/clefs/f-clef.svg | [FClef.svg](https://commons.wikimedia.org/wiki/File:FClef.svg) | [っ](https://commons.wikimedia.org/wiki/User:%E3%81%A3) | Use the offered [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) option |

The F-clef page offers multiple licences. This project uses CC BY 2.5: preserve the title, creator credit, source link and licence link, and identify any adaptations. This option has no ShareAlike requirement. Do not imply the creator endorses the app or impose additional restrictions on the licensed asset.

Keep CLEF_CREDITS.md with the assets and include its short linked credit in the site's footer or credits section when implemented. The G-clef credit is included as a courtesy; the F-clef attribution is required by the chosen licence.

The provided SVG files retain the original bytes and black fill. On the dark interface, use them as CSS alpha masks with background-color: currentColor, or use a carefully attributed inline adaptation. Setting color on an external img alone does not recolour its black paths. Use a light theme colour such as #F5F6FF and preserve the shape, including both bass-clef dots. README.md contains a mask example.

These files are purely vector paths, with no embedded raster images, script, or external rendering dependency. Reuse the same G/F asset mapping in predictions and at the top/bottom poles. Do not add a white box to make a black clef visible.

## Four controls in detail

### Phase bar

- Use a labelled native range input with integer settings 0 through 8 and step 1. Convert setting k to phase φ = kπ/4.
- The nine positions are 0, π/4, π/2, 3π/4, π, 5π/4, 3π/2, 7π/4 and 2π.
- Display the current phase in exact π notation. Show at least the ticks 0, π/2, π, 3π/2 and 2π; the full set may be shown if it fits.
- Update on input, not only on release.
- Preserve the shake setting when phase changes. The slider specifies the phase before the optional Hadamard operation; it is not a new phase gate applied after the shake.
- Preserve the distinction between slider positions 0 and 8. They describe physically equivalent states, but the thumb must stay at the endpoint selected by the user. Never normalise 8 to 0 in UI state.
- Use the requested π/4 step to avoid very fine volume changes. Do not promise that every adjacent position has a different audible result: without a shake the balance is always 50/50, and some shaken positions also share a balance.

### Magic shake

Use one native button labelled **Magic shake**, with a clear active appearance and aria-pressed indicating whether an odd number of shakes is applied.

Each click applies Hadamard once to the current state. Two clicks with no intervening phase change return the original state. Store this as a boolean because only odd/even parity matters.

A phase adjustment retains that boolean and recomputes the state from the new phase followed by the optional Hadamard. Refresh clears it. Measure retains it.

The button can use violet emphasis and a restrained glow when active. Do not add a separate H toggle, an X/Z selector or another shake control.

### Refresh

Use one native button labelled **Refresh**. Its action is always:

1. Stop and reset playback, including any pending start.
2. Set phaseStep to 0.
3. Set hadamardApplied to false.
4. Recompute the state and prediction.

The resulting prediction is 50% G-clef and 50% F-clef. This is an in-app reset, not a browser reload. It must not remove the author's text or discard already loaded audio buffers.

### Measure

Use the classic play symbol: a circle enclosing a right-pointing equilateral triangle, with **Measure** written beside it.

The circle, triangle and text must be one native button and one keyboard focus target. The icon is decorative when the adjacent text supplies the accessible name. It must not become a pause toggle or a fifth control.

On every click, stop existing playback first, recompute the prediction, then start both tracks from their common beginning with gains based on that prediction. Repeated clicks restart; they do not resume or layer additional copies.

Do not move the phase thumb, change the shake setting, collapse the state, or change the sphere arrow. The prediction is recomputed but remains numerically unchanged when the settings are unchanged.

If audio has not yet been supplied, keep the mathematical interaction functional and show a brief neutral status on activation, such as **Audio will be added later.** Do not claim that sound is playing, generate substitute music, or fetch a placeholder recording.

## Prediction display

Place one **Predicted outcomes** readout near the controls. Its visual form is:

**percentage, G-clef picture; percentage, F-clef picture**

For example, "30% [G-clef image], 70% [F-clef image]" describes the requested format, not a hard-coded or necessarily reachable setting. The finished interface uses images, not the bracketed text.

- Always show G-clef first and F-clef second.
- Use the unrounded probabilities for the model and audio. Display up to one decimal place, omitting .0.
- Compute displayed percentages so they add to 100.0%, for example by rounding the G percentage and using its complement for F.
- Values such as 85.4% / 14.6% are valid. Do not force them to 80/20 or the illustrative 30/70.
- Keep probability, clef identity, sphere poles and audio-track assignment consistent.
- Recompute after phase adjustment, shake, refresh and measure.
- These are predicted chances, not counts of sampled outcomes. There is no random-result log or additional probability mode.
- Provide equivalent screen-reader text, for example: **Treble voice: 85.4 percent. Bass voice: 14.6 percent.**

## Bloch sphere presentation

Use a clear sphere with restrained shading, an equator, a few meridians, and a vector from its centre to the current state. A fixed orthographic projection rendered with inline SVG is sufficient. Reuse an existing 3D renderer if the project already has one.

The top pole carries the G-clef picture and the bottom pole the F-clef picture. **These are the only labelled directions.** Do not place state kets, plus/minus state labels or other clef pictures on the remaining directions. Other axes may be faint geometric lines without labels.

Keep +z geometrically upward. Compute the arrow position from the actual three-dimensional state. De-emphasise rear geometry and avoid clipping the pole icons or arrowhead. A state on the surface can project inside the sphere's two-dimensional silhouette.

When the shake is off, the arrow moves around the equator as the phase changes. When it is on, the arrow moves on the corresponding vertical circle. The sign of the y coordinate after Hadamard matters; implement the formulas below.

Show φ next to the slider. Omit a sphere angle arc in this version so it cannot incorrectly imply that the post-shake vector still lies on the equator.

Measure leaves the arrow unchanged. Refresh returns it to the initial equatorial direction. A brief animation after a phase or shake action may help, but probabilities must come from the final mathematical state, never the interpolated drawing. Respect reduced motion and cancel obsolete animations.

Do not add camera-orbit, zoom or auto-rotation controls. Provide a concise textual description of the current prediction as the accessible alternative to the graphic.

## Visual design and page layout

Reference: https://hku-ccst9077.github.io/ and the user's supplied screenshot. The URL returned a GitHub Pages 404 during the original inspection on 1 December 2026; the screenshot established the visual direction. Do not assume its exact CSS or fonts were inspected.

Keep the screenshot's almost-black background, large rounded navy panel, darker inset cards, violet/pink accents, thin outlines and restrained glow. Adapt the style without copying the checkers branding, player configuration, modal close button or game controls.

| Token | Suggested value | Use |
| --- | --- | --- |
| Page background | #08090F | Page |
| Main surface | #23263B | Outer panel |
| Inset surface | #141621 | Sphere and controls |
| Raised surface | #2B2F44 | Notes and small readouts |
| Border | #484A86 | Subtle outlines |
| Primary text | #F5F6FF | Labels and values |
| Secondary text | #B3B8D6 | Supporting text |
| Violet accent / fill | #6357FF / #5143D6 | Slider and shake |
| Pink accent / fill | #FF1F63 / #C9144C | Measure |
| Highlight | #FFC247 | State vector or small emphasis |

These are proposed approximations. Use CSS variables. Use the darker fills beneath white button text; target normal-text contrast of at least 4.5:1. Refresh should be visually secondary but fully readable.

Use a geometric sans-serif with a system fallback, optionally a local squared display font for the provisional title **QUANTUM PHASE LAB**. Keep the small course label **CCST9077 PROJECT**. Restrict uppercase and wide tracking to short headings and buttons; future prose uses ordinary sentence case.

Use a centred shell around 1180 px maximum width, 32–40 px outer radius, 20–24 px card radius and an 8/12/16/24/32/48 px spacing scale. Use solid usable surfaces without a compulsory introductory modal.

| Region | Desktop | Mobile |
| --- | --- | --- |
| Header | Compact title and course label | Smaller title |
| Sphere | Left, roughly 60% of workspace | First, full width |
| Controls | Right, roughly 40% | Below sphere |
| Author's text | Full width below workspace | Below controls |

Within the controls card, group the phase bar, the shake/refresh pair, the prediction, and the circle-plus-triangle Measure button. The prediction should be easy to inspect before pressing Measure.

Stack the workspace near 900 px, adjusting to actual fit. Keep all four controls easy to find, with no horizontal overflow at 390 px or 320 px. Use a responsive sphere stage roughly 280–480 px across as space permits.

## Author's text space

Provide a distinct article below the workspace titled **Analysis & Notes**, with generous empty space and source comments marking:

- TODO_AUTHOR_ANALYSIS
- TODO_AUTHOR_COMMENTS
- TODO_AUTHOR_EXPLANATIONS

Use only a short neutral placeholder such as **Project notes will be added here.** Do not fill the area with invented course explanations.

This is an author-populated display section, not a visitor form or editor. It should support future paragraphs, headings, lists, links and equations. Use a minimum height around 220 px when empty and natural height when populated; constrain long prose to about 65–75 characters per line.

Keep the article outside the region re-rendered by controls. No action, including Refresh, may erase it.

## Mathematical implementation (not interface copy)

The internal state consists of phaseStep k in {0, …, 8} and hadamardApplied h in {false, true}. Derive all quantum values from these settings; keep audio status separate.

Prepare the column vector

$$
s(\phi)=\frac{1}{\sqrt{2}}
\begin{pmatrix}1\\e^{i\phi}\end{pmatrix},
\qquad \phi=k\pi/4.
$$

The first component corresponds to the G-clef outcome and the second to F-clef. Apply the optional operation after this preparation:

$$
H=\frac{1}{\sqrt{2}}\begin{pmatrix}1&1\\1&-1\end{pmatrix},
\qquad s_{\mathrm{current}}=H^h s(\phi),\qquad H^2=I.
$$

Equivalent Bloch-vector formulas, suitable for a lightweight implementation:

$$
\mathbf r =
\begin{cases}
(\cos\phi,\ \sin\phi,\ 0), & h=0,\\
(0,\ -\sin\phi,\ \cos\phi), & h=1.
\end{cases}
$$

The general Hadamard transformation is (x, y, z) → (z, −y, x). Do not omit the y sign change.

There is one fixed measurement, with top and bottom outcomes. For the current vector:

$$
p_G=(1+z)/2,\qquad p_F=(1-z)/2.
$$

Thus the unshaken prediction is always 1/2, 1/2. With the shake applied:

$$
p_G=\cos^2(\phi/2),\qquad p_F=\sin^2(\phi/2).
$$

Changing the phase retains h and rebuilds this preparation. It is not a history of incremental rotations on the already-shaken state. This ordering is essential for the intended phase-dependent audio.

Keep full precision internally, clamp only floating-point overshoot, and round only for display. Reject invalid phase indices instead of silently changing them. Measure changes playback state only.

## Audio integration contract

Audio files arrive later. Define a small replaceable audio module now, with independent G-clef and F-clef tracks. The interface and mathematical tests must work without those files.

### Action ordering

Route every phase adjustment, shake, refresh and measure through the same sequence:

1. Invalidate any earlier pending playback request.
2. Stop every playing or scheduled voice and reset its playback position.
3. Apply the control's state change, if any.
4. Recompute the Bloch vector and probabilities.
5. Render the sphere, control state and prediction.
6. Only for Measure, start both tracks at offset zero using a snapshot of those probabilities.

Stop sound as soon as a phase-slider adjustment begins, rather than waiting for release. An action that leaves the numerical settings unchanged still stops sound. Do not bind both a pointer handler and a click handler in a way that performs a button action twice.

Use an action generation number or equivalent cancellation mechanism. An old loading, decoding or audio-resume promise must not start playback after a newer action. Stop/reset must be safe when no audio is playing. A late completion callback from an old play must not overwrite the current playback status.

### Playback and gain

- Start both supplied tracks on a shared audio timeline at the same scheduled time and offset zero. Prefer decoded buffers and a common audio clock when implementing this.
- Preserve intentional leading silence, rests and different voice entrances. Do not trim each stem to its first note.
- Play each track once. No looping, resume, autoplay, overlapping copies or independently drifting starts.
- Use linear gain weights g_G = p_G and g_F = p_F as the initial mapping. A 30/70 prediction means weights 0.3 and 0.7, before any fixed shared master gain.
- At 0% a voice is silent; at 100% it uses its full configured reference gain. Do not round gain weights to the displayed percentages.
- The percentages describe measurement chances and mix weights, not exact perceived loudness. Do not claim perceptual loudness is linear or introduce an unrequested square-root/logarithmic remapping.
- Track balance/headroom may be calibrated once when the real recordings arrive. Keep that calibration fixed across phase settings so the same probabilities produce the same mix.
- Stop both voices on any new action. A very short anti-click fade is acceptable only if cancellation is prompt and a replacement playback starts after the old sources are silenced.
- Repeated Measure clicks always restart the pair together from the beginning with the current weights.
- A missing or failed track must yield a clear short status, never a silently altered one-track mixture. If audio is unavailable, the rest of the interaction remains usable.
- Add no separate pause, stop, volume or track-selection control in this version.

## Suggested code boundaries

| File/module | Responsibility |
| --- | --- |
| index.html | Semantic layout, four controls, notes placeholders |
| styles.css | Theme, responsive layout, focus and motion settings |
| js/quantum.mjs | Pure settings-to-state and probability calculations |
| js/sphere.js | Projection, arrow and pole-clef rendering |
| js/audio.js | Two-track playback, gains, cancellation and reset |
| js/app.js | One action dispatcher and coordinated rendering |
| assets/clefs/ | Reusable local G-clef and F-clef pictures |
| tests/ | Focused mathematical and interaction tests |

Suggested pure functions are stateFromSettings(phaseStep, hadamardApplied), applyHadamard(bloch), and predictOutcomes(bloch). Use outcome keys gClef and fClef, not ambiguous left/right or first/second voice names.

Suggested audio interface: stopAndReset() and playFromBeginning({gClef, fClef}, generation). These names are illustrative; preserve the behavioural contract rather than building an unnecessary framework.

The initial settings are phaseStep = 0 and hadamardApplied = false, with no playback. Cache audio assets independently of settings. Refresh clears the settings and playback, not the cache.

## Accessibility

- Use one native slider and three native buttons, with visible focus.
- Slider arrows move by one π/4 step; Home and End select 0 and 2π.
- Expose the selected phase in readable words and the shake's pressed state.
- Keep touch targets at least 44 px and preserve usability at 200% text zoom.
- Supply accessible names for the clefs and the Measure button; avoid duplicate announcements from decorative copies.
- Use colour together with text/pressed state, never as the only signal.
- Announce concise action results politely; do not continuously announce animation frames.
- Support reduced motion, keyboard-only use and normal mobile scrolling.

## Acceptance checks

### Numerical checkpoints

The table shows displayed G-clef/F-clef percentages. Tests should compare the underlying formulas at full precision, with a tolerance around 1e−12.

| Phase | Shake off: G / F | Shake on: G / F |
| --- | --- | --- |
| 0 | 50% / 50% | 100% / 0% |
| π/4 | 50% / 50% | 85.4% / 14.6% |
| π/2 | 50% / 50% | 50% / 50% |
| 3π/4 | 50% / 50% | 14.6% / 85.4% |
| π | 50% / 50% | 0% / 100% |
| 5π/4 | 50% / 50% | 14.6% / 85.4% |
| 3π/2 | 50% / 50% | 50% / 50% |
| 7π/4 | 50% / 50% | 85.4% / 14.6% |
| 2π | 50% / 50% | 100% / 0% |

Check that every vector has unit length, every probability pair sums to one, and Hadamard applied twice restores the original vector, including its y component.

### Interaction checks

- The app has exactly four controls and no leftover X/Z measurement or preparation buttons.
- Two shakes restore the same state and prediction at the selected phase.
- Changing phase preserves shake parity and follows the specified operation order.
- Refresh from any setting restores phase 0, shake off and a 50/50 prediction.
- 0 and 2π give the same vector and probabilities while retaining distinct thumb positions.
- Measure recomputes the prediction and preserves the phase, shake and arrow.
- Every action stops playing and pending audio; only Measure starts new playback.
- Both tracks start from offset zero together, preserving the supplied timeline.
- Repeated Measure clicks restart rather than overlap; other actions during loading prevent a stale start.
- Actual gains use the exact predicted weights, including silence at probability zero.
- Missing audio leaves a functioning visual app and a truthful playback status.
- Sphere poles and predictions use the correct clef pictures, with no default Dirac notation.
- Author text survives every action, including Refresh.
- Keyboard, touch, small screens, text zoom and reduced motion remain usable.

Use deterministic model tests and a fake audio adapter/controllable promises to verify action ordering and cancellation. When recordings become available, additionally verify timing and mix changes by listening. Do not claim listening checks passed before audio exists.

When implementing, report the files changed, the checks actually performed and any remaining limitations. This design brief alone does not establish that the app or audio has been implemented.


