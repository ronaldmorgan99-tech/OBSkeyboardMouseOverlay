// Built from the OBS overlay src/trail.ts and src/motion-radar.ts.
var CS2MotionRadar = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // bundle-radar.js
  var bundle_radar_exports = {};
  __export(bundle_radar_exports, {
    MotionRadar: () => MotionRadar,
    Trail: () => Trail
  });

  // repo/src/trail.ts
  var IDLE = 240;
  var HOLD = 220;
  var FADE = 600;
  var LIMIT = 1024;
  function chordError(a, b, c) {
    const dx = c.x - a.x, dy = c.y - a.y;
    const u = Math.max(0, Math.min(1, ((b.x - a.x) * dx + (b.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return (b.x - a.x - u * dx) ** 2 + (b.y - a.y - u * dy) ** 2;
  }
  function compact(points) {
    const candidates = [];
    for (let i = 1; i < points.length - 1; i++) {
      if (points[i].firing === points[i + 1].firing) {
        candidates.push({ index: i, error: chordError(points[i - 1], points[i], points[i + 1]) });
      }
    }
    candidates.sort((a, b) => a.error - b.error);
    const drop = /* @__PURE__ */ new Set();
    const budget = LIMIT / 4;
    for (const { index } of candidates) {
      if (!drop.has(index - 1) && !drop.has(index + 1)) drop.add(index);
      if (drop.size === budget) break;
    }
    const kept = points.filter((_, i) => !drop.has(i));
    return kept.slice(Math.max(0, budget - drop.size));
  }
  var Trail = class {
    constructor() {
      this.points = [];
      this.last = -Infinity;
      this.minX = 0;
      this.maxX = 0;
      this.minY = 0;
      this.maxY = 0;
      this.gesture = 0;
      this.revision = 0;
    }
    get extentX() {
      return Math.max(-this.minX, this.maxX);
    }
    get extentY() {
      return Math.max(-this.minY, this.maxY);
    }
    add(dx, dy, time, firing) {
      if (![dx, dy, time].every(Number.isFinite) || !dx && !dy || Math.abs(dx) > 32768 || Math.abs(dy) > 32768 || time < this.last) return;
      if (time - this.last >= IDLE) {
        this.points = [{ x: 0, y: 0, firing }];
        this.minX = this.maxX = this.minY = this.maxY = 0;
        this.gesture++;
      }
      const last = this.points[this.points.length - 1];
      const x = last.x + dx, y = last.y + dy;
      this.minX = Math.min(this.minX, x);
      this.maxX = Math.max(this.maxX, x);
      this.minY = Math.min(this.minY, y);
      this.maxY = Math.max(this.maxY, y);
      this.last = time;
      this.points.push({ x, y, firing });
      this.revision++;
      if (this.points.length > LIMIT) this.points = compact(this.points);
    }
    path() {
      return this.points;
    }
    opacity(now) {
      return Math.max(0, Math.min(1, 1 - (now - this.last - IDLE - HOLD) / FADE));
    }
  };

  // repo/src/motion-radar.ts
  var MARGIN = 13;
  var BANDS = 28;
  var clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  function paintRibbon(ctx, points, scale) {
    const lengths = points.map((p, i) => i ? Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y) : 0);
    const total = lengths.reduce((sum, n) => sum + n, 0);
    if (!total) return;
    const bands = Math.min(BANDS, Math.max(2, Math.ceil(total * scale / 4)));
    const short = Math.min(1, total * scale / 16);
    let distance = 0, band = 0;
    ctx.lineCap = "butt";
    ctx.lineJoin = "round";
    const stroke = (firing) => {
      const t = (band + 0.5) / bands;
      const glint = Math.max(0, (t - 0.72) / 0.28);
      const rgb = firing ? [251, 113 + 65 * glint, 147 + 47 * glint] : [250, 204 + 22 * glint, 21 + 115 * glint];
      ctx.strokeStyle = "rgba(" + rgb.map(Math.round).join(",") + "," + (0.19 + 0.81 * Math.sqrt(t)) + ")";
      ctx.lineWidth = (0.8 + 3.8 * t ** 0.85) * short / scale;
      ctx.stroke();
    };
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const end = distance + lengths[i];
      while (band + 1 < bands && (band + 1) * total / bands < end) {
        const cut = (band + 1) * total / bands;
        const u = (cut - distance) / lengths[i];
        const x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u;
        const overlap = Math.min(0.45 / scale, end - cut);
        ctx.lineTo(x + (b.x - a.x) * overlap / lengths[i], y + (b.y - a.y) * overlap / lengths[i]);
        stroke(b.firing);
        ctx.beginPath();
        ctx.moveTo(x, y);
        band++;
      }
      ctx.lineTo(b.x, b.y);
      if (i === points.length - 1 || b.firing !== points[i + 1].firing) {
        stroke(b.firing);
        if (i === points.length - 1) {
          ctx.fillStyle = ctx.strokeStyle;
          ctx.beginPath();
          ctx.arc(b.x, b.y, ctx.lineWidth / 2, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
      }
      distance = end;
    }
  }
  function paintGrid(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    const spacing = Math.max(12, Math.round(Math.min(w, h) / 5));
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = "rgba(210,222,235,0.10)";
    ctx.beginPath();
    for (let x = cx % spacing; x < w; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = cy % spacing; y < h; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, spacing * 1.55, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = "rgba(225,231,238,0.27)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy);
    ctx.lineTo(cx + 3, cy);
    ctx.moveTo(cx, cy - 3);
    ctx.lineTo(cx, cy + 3);
    ctx.stroke();
  }
  var MotionRadar = class {
    constructor() {
      this.ink = document.createElement("canvas");
      this.brush = this.ink.getContext("2d");
      this.scale = 1;
      this.ox = 0;
      this.oy = 0;
      this.previousTime = -Infinity;
      this.gesture = -1;
      this.source = null;
      this.revision = -1;
      this.previousAlpha = -1;
    }
    draw(canvas, ctx, trail, now) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.round(w * dpr), height = Math.round(h * dpr);
      const resized = canvas.width !== width || canvas.height !== height || this.ink.width !== width || this.ink.height !== height;
      if (resized) {
        canvas.width = this.ink.width = width;
        canvas.height = this.ink.height = height;
      }
      const fresh = trail !== this.source || trail.gesture !== this.gesture;
      if (fresh) {
        this.scale = 1;
        this.ox = this.oy = 0;
        this.source = trail;
        this.gesture = trail.gesture;
      }
      const alpha = trail.opacity(now);
      const spanX = trail.maxX - trail.minX, spanY = trail.maxY - trail.minY;
      const visible = Math.hypot(spanX, spanY) >= 6 && alpha > 0;
      const dt = clamp(now - this.previousTime, 0, 100);
      this.previousTime = now;
      let updateInk = fresh || resized || this.revision !== trail.revision;
      if (visible) {
        const aw = Math.max(1, w - 2 * MARGIN), ah = Math.max(1, h - 2 * MARGIN);
        const fit = Math.min(aw / Math.max(1, spanX), ah / Math.max(1, spanY));
        const target = Math.min(1, fit * 0.84);
        const ease = now - trail.last < IDLE ? 1 - Math.exp(-dt / 95) : 0;
        const follow = (a, b) => Math.abs(a - b) < 1e-4 ? b : a + (b - a) * ease;
        const scale = Math.min(fit, follow(this.scale, target));
        const offset = (lo, hi, room, current) => {
          const lower = -room / 2 - lo * scale, upper = room / 2 - hi * scale;
          const centered = -(lo + hi) * scale / 2;
          const weight = clamp((hi - lo) * scale / room * 2 - 0.4, 0, 1);
          return clamp(follow(current, centered * weight), lower, upper);
        };
        const ox = offset(trail.minX, trail.maxX, aw, this.ox);
        const oy = offset(trail.minY, trail.maxY, ah, this.oy);
        updateInk ||= scale !== this.scale || ox !== this.ox || oy !== this.oy;
        this.scale = scale;
        this.ox = ox;
        this.oy = oy;
        if (updateInk) {
          this.brush.resetTransform();
          this.brush.clearRect(0, 0, width, height);
          this.brush.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (w / 2 + ox), dpr * (h / 2 + oy));
          paintRibbon(this.brush, trail.path(), scale);
        }
      }
      if (!updateInk && alpha === this.previousAlpha) return;
      this.revision = trail.revision;
      this.previousAlpha = alpha;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      paintGrid(ctx, w, h);
      if (visible) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = "rgba(255,218,185,0.22)";
        ctx.shadowBlur = 3 * dpr;
        ctx.drawImage(this.ink, 0, 0, w, h);
        ctx.restore();
      }
    }
  };
  return __toCommonJS(bundle_radar_exports);
})();
