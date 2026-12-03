# Experimental GeForce NOW browser preview (not OBS)

Build from source with `python tools/gfn-preview/build.py CS2-GeForce-NOW-preview.html`.
End users open the output in a desktop Chrome or Edge browser. No Python is needed to use the file.
Share only the GeForce NOW tab with permission. The preview makes no network requests, does not inject into the game or NVIDIA's page, and leaves OBS mode unchanged.
The output is a view or silent recording, not an overlay inside the GeForce NOW tab. The camera trail estimates scene translation and does not measure mouse input or clicks. Large turns, scene cuts, and low texture can produce gaps.
Learn HUD samples using a tight crop around the visible equipped-weapon indicator. Keep the game HUD scale and resolution consistent. Samples reset when sharing stops or the crop changes. Use manual selection if the indicator is absent or unreadable.
If the browser blocks tab sharing or suppresses capture of the stream, the tool cannot override it.

On supported desktop Chrome or Edge, **Always on Top** opens a browser-managed
Picture-in-Picture window that shows the estimated camera trail and weapon
badge without the video. Drag it to a corner, leave the source preview tab
open, and play in a window if game fullscreen covers floating windows.
The operating system and browser control floating-window position and stacking.
The window closes when the preview tab closes. It is not click-through.
