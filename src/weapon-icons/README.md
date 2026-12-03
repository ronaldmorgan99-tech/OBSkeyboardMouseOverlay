# CS2 overlay icon artwork

See [the weapon catalog](../../weapon-catalog.json) for the exact file IDs
and display names. Save each icon as `<catalog ID>.svg` here, then rebuild
with `npm run build`. Use `weapon_m4a1.svg` for the M4A4 and
`weapon_sg556.svg` for the SG 553. Alias IDs are accepted as telemetry,
but the artwork uses the canonical names.

Use original right-facing side profiles with the same `0 0 160 56` viewBox,
around 6 units of optical padding, a transparent background, warm ivory
(`#F5EBD8`) and restrained gold (`#FACC15`). Check legibility at 112 × 40 px.
Use simple self-contained vector shapes without scripts, external references,
embedded raster images, decorative glow, backgrounds or text. The badge
renders the name separately. Supported weapons without art show a text badge;
the three existing rifle silhouettes remain as fallbacks.
