# MR icons
Open catalog.html for previews. Edit the SVG sources in svg/. Use a 24 × 24 viewBox, 2 px strokes and rounded joins and caps. The catalogue uses the same CSS masks and theme as the site.
Load icons.css and use <i class="mr-icon mr-search" aria-hidden="true"></i> beside a visible label.
For icon-only buttons put aria-label on the button. Icons inherit currentColor. Set font-size to 16, 18, 20 or 24px.
Standalone files are in svg/. All paths are original. Platform logos are outside this set.

Use mr-language with the destination language label (EN or ID) in the header.

Run node tools/build.mjs after editing the SVG files to regenerate the embedded CSS masks.
