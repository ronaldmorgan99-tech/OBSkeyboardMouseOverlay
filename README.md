# OBS Keyboard + Mouse Overlay

A browser-based keyboard/mouse input overlay designed for OBS Browser Source.

> ✅ **Status:** This app is ready for build and launch.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start development server:
   ```bash
   npm run dev
   ```
3. Build production bundle:
   ```bash
   npm run build
   ```

## OBS Browser Source Notes (Focus + Input Limitations)

When this overlay runs as an **OBS Browser Source**, browser-origin input events have important limitations:

- Keyboard and mouse DOM events are only reliable while the Browser Source has focus.
- During normal gameplay, your game usually has focus, so Browser Source key/mouse events can be missing or stale.
- Mouse movement in Browser Source is not global OS mouse tracking; it reflects pointer activity inside the Browser Source context.

Because of this, **browser-events mode alone is best-effort** for live capture.

## Reliable Input Pipeline (with Fallback)

The app now supports two input providers behind a shared input pipeline:

1. **Browser Events Provider** (default)
   - Uses `window` keyboard/mouse/wheel listeners.
2. **WebSocket Provider** (optional external input)
   - Connects to a local/external companion process (for example, an OBS plugin or helper app) that pushes JSON input events.

### Fallback behavior

If External Input Mode is enabled but WebSocket is unavailable:

- The app shows the external connection status in the UI.
- The overlay automatically falls back to Browser Events Provider until WebSocket becomes connected.

This keeps the overlay responsive even when the external pipeline is temporarily down.

## External Input Mode

Open the settings panel and enable **External Input Mode**, then set a WebSocket URL (default: `ws://127.0.0.1:4456`).

Supported JSON event shapes:

```json
{ "type": "key", "code": "KeyW", "pressed": true }
{ "type": "mouse_button", "button": 0, "pressed": true }
{ "type": "mouse_move", "x": 0.42, "y": 0.77 }
{ "type": "wheel", "direction": "up" }
{ "type": "wheel", "deltaY": -120 }
{ "type": "snapshot", "activeKeys": ["KeyW"], "activeMouseButtons": [0], "mousePos": { "x": 0.5, "y": 0.5 } }
```

Notes:
- `x` and `y` are normalized to `0..1`.
- `snapshot` is optional and can be used to periodically fully resync state.
A real-time browser overlay for streamers that visualizes keyboard and mouse input for OBS scenes.

## What this app does

This project renders a live input overlay in the browser that can be added as an OBS Browser Source.

### Key features

- **Keyboard overlay** with active key highlighting (QWER row, Shift/ASDF row, Ctrl/Space row).
- **Mouse overlay** with left/right/middle click states, wheel activity, and pointer movement feedback.
- **Built-in visual presets** (`Neon Elite`, `Cyber Stealth`, `Glass Minimal`, `Inferno Pro`).
- **Chroma key mode** (solid green background) for OBS Chroma Key filtering.
- **Transparent mode** for direct alpha compositing in OBS Browser Source.
- Additional tuning options for colors, glow, scanlines, spacing, animation speed, and optional RGB cycling.

---

## Local setup

### Prerequisites

- Node.js 18+ (recommended)
- npm

### Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Open the overlay in your browser:

   - `http://localhost:3000`
   - If running from another machine on your LAN, use your host IP and port `3000`.

### Optional build / deploy

Build static assets:

```bash
npm run build
```

Preview production build locally:

```bash
npm run preview
```

You can deploy the generated `dist/` folder to any static host (or serve it behind your preferred web server) and then point OBS Browser Source to that URL.

> Note: A Gemini/AI Studio API key is **not required** for the overlay behavior described above.

---

## OBS Browser Source setup

1. In OBS, add a new **Browser Source**.
2. Set URL to your running overlay page (for example `http://localhost:3000`).
3. Suggested starting size:
   - **Width:** `1920`
   - **Height:** `1080`
   - Match this to your scene/output resolution as needed.
4. Set **FPS** to `60` for smooth input animations (use `30` if performance is limited).
5. Enable **Shutdown source when not visible** only if you are okay with it resetting when hidden.
6. Enable **Refresh browser when scene becomes active** if you want a fresh state per scene switch.
7. If needed, add custom CSS in Browser Source (optional):

   ```css
   body { margin: 0; background: transparent !important; overflow: hidden; }
   ```

### Transparency / chroma workflow

- **Transparent workflow (recommended):**
  - Turn on **Transparent Mode** in the overlay settings panel.
  - In OBS Browser Source, enable transparent background support (default behavior for Browser Source).
  - No chroma filter needed.

- **Chroma workflow (fallback):**
  - Turn on **Chroma Key** in the overlay settings panel (green background).
  - In OBS, add a **Chroma Key** filter to the Browser Source and key out green.
  - Adjust similarity/smoothness until the green background is fully removed.

---

## Known limitations

- The overlay updates from browser input events, so it generally needs active browser focus/captured input to reflect key presses.
- In OBS, Browser Sources may not receive global keyboard input unless the source is interacted with (or the app is used via a focused browser window).
- Mouse/keyboard behavior can vary across OS/browser/OBS combinations.

---

## Troubleshooting

### Overlay is not updating

- Confirm the URL loads and stays active in a normal browser tab first.
- Ensure the Browser Source is visible in the active scene.
- Refresh the Browser Source cache/reload the source.
- If you need live key capture, test in a focused browser tab to verify input event flow.

### Green screen is still visible

- If using **Transparent Mode**, make sure **Chroma Key** is disabled.
- If using **Chroma Key mode**, add or retune OBS Chroma Key filter settings (similarity/smoothness/spill reduction).
- Avoid enabling both workflows at once; use one mode at a time.

### Performance tuning

- Lower Browser Source FPS from `60` to `30`.
- Reduce visual complexity in settings (glow strength, scanlines, heavy effects).
- Lower Browser Source resolution if needed.
- Close extra browser tabs/apps consuming GPU/CPU resources.
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## OBS quick setup

You can preconfigure a clean browser-source URL for OBS using query params, so you do not need to toggle settings each launch.

### Supported URL flags

- `mode=overlay`
  - Enables overlay mode behavior and automatically hides the settings button/panel.
- `hideSettings=1`
  - Hides the settings button/panel (also accepts `true`).
- `transparent=1`
  - Enables transparent mode on load (also accepts `true`).
- `preset=<Preset Name>`
  - Applies a preset at startup (case-insensitive), e.g. `preset=Neon%20Elite`.

### Example OBS URL

```text
http://localhost:5173/?mode=overlay&hideSettings=1&transparent=1&preset=Neon%20Elite
```

## Desktop app (Tauri)

### Prerequisites

- Rust installed via `rustup`
- On Windows: Visual Studio Build Tools
- On Windows: WebView2 Runtime

### Commands

```bash
npm install
npm run tauri dev
npm run tauri build
```

The packaged desktop artifacts are written to `src-tauri/target/release/bundle/`.

## CS2 mouse trail and equipped weapon (OBS on Windows)

This copy adds a real relative-motion trail. Moving is enough to start the trail; the portions drawn with the left button held turn pink. The view automatically scales to fit the stroke. After a pause it holds briefly then fades over three seconds; the next stroke starts at center without a line connecting it to the old stroke.

1. On the Windows PC running CS2 and OBS, install Node.js 24 and Python 3.10 or newer. From this project folder, run `npm ci` then `npm run build`.
2. In Steam, use **CS2 → Manage → Browse local files**. From that game folder, find `game\csgo\cfg`. In PowerShell, run `py companion/server.py --install-gsi "C:\path\to\Counter-Strike Global Offensive\game\csgo\cfg"`. This writes the matching GSI file with a local token. Restart CS2 if already running.
3. Double-click `start-obs-overlay.cmd` or run `py companion/server.py`. Leave that terminal open while streaming. Look for “Windows mouse input ready.”
4. In OBS, add a **Browser Source**, uncheck **Local file**, and paste `http://127.0.0.1:4457/?mode=overlay&transparent=1&companion=1`. Start at 1560×650, 60 FPS if using a custom frame rate. Click **Interact** to try browser key events; return focus to CS2 to test the companion's mouse capture. If port 4457 is occupied, stop the conflicting process before launching.

Valve's Game State Integration supplies the actually equipped weapon, not a guess based on a key press. The overlay includes original SVG artwork for all 34 supported firearms plus the Zeus x27. For artwork changes, use the [icon naming and design guide](src/weapon-icons/README.md). If an icon is missing, the badge shows the weapon name; AK-47, M4A4, and M4A1-S also have built-in backup artwork. Knives, grenades, spectators, holstered weapons, and data older than five seconds do not display a badge. The companion binds to loopback only. It verifies a local GSI token, forwards only live mouse data while `cs2.exe` is foreground, and does not record global keys, read game memory, inject, or send inputs to CS2. The existing browser keyboard and external WebSocket keyboard inputs are unchanged. Without an existing global keyboard provider, OBS browser key events still require the overlay page to be focused.

### Existing browser and WebSocket modes

Browser fallback tracks `movementX` and `movementY` while the overlay receives events. Third-party WebSocket providers may send `{"type":"mouse_move","dx":3,"dy":-2,"firing":false}` and `{"type":"weapon","weapon":"weapon_ak47"}`. The old normalized `x`/`y` still drive the mouse graphic, but do not draw a trail because absolute cursor resets can't be distinguished reliably from actual movement. OBS's local companion mode and the existing WebSocket mode are alternative input sources. The Tauri shortcut and app settings were not modified.

### Verify

```text
npm run lint
npm run build
node --test tests/trail.test.ts tests/weapon-catalog.test.ts
python -m unittest discover -s tests
```

The automated tests cover sizing logic inputs, look-only and firing paths, fade/reset, bounded high-rate sampling, local access controls, weapon switching, spectator and stale data, and HTTP event transport. The Windows live check is separate: open a CS2 practice map with each rifle, confirm the Browser Source while CS2 has focus, swing and spray, then alt-tab and check that the companion stops recording movement. A Linux build and simulated GSI packets do not replace this check.


## GeForce NOW browser preview (no install)

In the main overlay, use **Settings → Play Mode → Open Play Mode settings**.
Choose **I play in GeForce NOW** or **I use OBS** on the setup page. You can
change your choice under **Settings → Play Mode** later. **Try demo** runs
with simulated input and does not ask to share your screen.

Open the standalone HTML in desktop Chrome or Edge. Share only the GeForce NOW
tab, then turn on **Always on Top** to float the camera trail and weapon badge
over a windowed game. Screen sharing estimates camera movement and learns the
equipped weapon from a HUD crop; it does not provide raw mouse input,
keyboard events, or Valve Game State Integration. See the
[browser preview guide](tools/gfn-preview/README.md) for the build command
and setup steps. The tagged browser releases provide a ready-to-open HTML file.
Import or export a HUD profile to share tested weapon samples with players using
the same HUD layout. All 35 icons are included; automatic matching needs a profile
or learned samples. The GeForce NOW mouse extension and the OBS radar are unchanged.
