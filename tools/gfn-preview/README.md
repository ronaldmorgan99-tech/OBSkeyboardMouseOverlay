# Experimental GeForce NOW browser preview (not OBS)

`npm run build` produces `dist/CS2-GeForce-NOW-Always-on-Top.html`.
For just the standalone file, run `python tools/gfn-preview/build.py CS2-GeForce-NOW-preview.html` (Node is required at build time).
The main overlay settings link to the play-mode picker in both the Vite dev server and built app.
End users open the output in a desktop Chrome or Edge browser. No Python is needed to use the file.
Share only the GeForce NOW tab with permission. The preview makes no network requests, does not inject into the game or NVIDIA's page, and leaves OBS mode unchanged.
The output is a view or silent recording, not an overlay inside the GeForce NOW tab. The camera trail estimates scene translation and does not measure mouse input or clicks. Large turns, scene cuts, and low texture can produce gaps.
Open **Weapon detection and HUD profile** to import a shared JSON profile or
learn a sample using a tight crop around the equipped-weapon indicator. Imported
and learned samples stay in this browser when storage is available, even after
you stop sharing. Export the active profile before replacing it or changing the
crop. Clear a single weapon to retrain it without losing the rest.

A profile contains normalized crop coordinates, the stream aspect ratio, and
numerical edge patterns, not screenshots or video. Matching is local and will
skip a profile if the video aspect ratio is noticeably different. Match the
original player's HUD scale, position, and stream layout even if your aspect
ratio is the same. The app comes with all 35 icons, but does not ship a
community-verified profile. Use manual selection if the indicator is unreadable.
The setup screen shows tab sharing, video frames, floating-window state, and
weapon matching separately.
If the browser blocks tab sharing or suppresses capture of the stream, the tool cannot override it.

On supported desktop Chrome or Edge, **Always on Top** opens a browser-managed
Picture-in-Picture window that shows the estimated camera trail and weapon
badge without the video. Drag it to a corner, leave the source preview tab
open, and play in a window if game fullscreen covers floating windows.
The operating system and browser control floating-window position and stacking.
The window closes when the preview tab closes. It is not click-through.

Choose a play mode on first use, or switch later in **Settings → Play Mode**.
Switching away from GeForce NOW stops sharing and closes the floating window.
Choosing OBS shows local setup instructions; it does not start the companion.
**Try demo** displays sample input without sharing anything. Browser settings
include Compact/Stream presets, size, opacity, preview corner, trail duration,
and separate camera trail and weapon badge switches. Settings save locally
where the browser permits storage; export a profile to back up its samples. The floating
window itself is positioned by dragging it, not with the preview corner picker.


### GitHub download for a tagged version

Push an `overlay-v*` tag from a tested commit, for example `overlay-v1.0.0`.
The packaging workflow verifies the build and publishes the single
`CS2-GeForce-NOW-Always-on-Top.html` file as a GitHub Release asset. Download
the HTML from that release and open it in a desktop browser; no installer,
Node, Python, or Codespace is needed to use it.
