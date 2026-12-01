# CCST9077 clef assets

This package contains the original vector versions of the two clefs selected by the author.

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

