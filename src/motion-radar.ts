import {IDLE, type Point, type Trail} from './trail';

const MARGIN = 13;
const BANDS = 28;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

// Split by distance traveled, including inside a single large raw input report.
// Keep every vertex between cuts, so even a one-report flick has its original corner.
function paintRibbon(ctx: CanvasRenderingContext2D, points: Point[], scale: number) {
  const lengths = points.map((p, i) => i ? Math.hypot(p.x-points[i-1].x, p.y-points[i-1].y) : 0);
  const total = lengths.reduce((sum, n) => sum + n, 0);
  if (!total) return;
  const bands = Math.min(BANDS, Math.max(2, Math.ceil(total * scale / 4)));
  const short = Math.min(1, total * scale / 16);
  let distance = 0, band = 0;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  const stroke = (firing: boolean) => {
    const t = (band + 0.5) / bands;
    const glint = Math.max(0, (t - 0.72) / 0.28);
    const rgb = firing ? [251, 113 + 65*glint, 147 + 47*glint] : [250, 204 + 22*glint, 21 + 115*glint];
    // The cap has exactly the same diameter as the ribbon at its end.
    ctx.strokeStyle = 'rgba(' + rgb.map(Math.round).join(',') + ',' + (0.19 + 0.81*Math.sqrt(t)) + ')';
    ctx.lineWidth = (0.8 + 3.8*t**0.85) * short / scale;
    ctx.stroke();
  };
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    const end = distance + lengths[i];
    while (band + 1 < bands && (band + 1) * total / bands < end) {
      const cut = (band + 1) * total / bands;
      const u = (cut - distance) / lengths[i];
      const x = a.x + (b.x-a.x)*u, y = a.y + (b.y-a.y)*u;
      // Subpixel overlap closes antialias seams without rounding each band into a bead.
      const overlap = Math.min(0.45 / scale, end-cut);
      ctx.lineTo(x + (b.x-a.x)*overlap/lengths[i], y + (b.y-a.y)*overlap/lengths[i]);
      stroke(b.firing);
      ctx.beginPath();
      ctx.moveTo(x, y);
      band++;
    }
    ctx.lineTo(b.x, b.y);
    if (i === points.length-1 || b.firing !== points[i+1].firing) {
      stroke(b.firing);
      if (i === points.length-1) {
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.arc(b.x, b.y, ctx.lineWidth/2, 0, 2*Math.PI);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
    }
    distance = end;
  }
}

function paintGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const cx = w/2, cy = h/2;
  const spacing = Math.max(12, Math.round(Math.min(w,h)/5));
  ctx.lineWidth = 0.65;
  ctx.strokeStyle = 'rgba(210,222,235,0.10)';
  ctx.beginPath();
  for (let x = cx % spacing; x < w; x += spacing) { ctx.moveTo(x,0); ctx.lineTo(x,h); }
  for (let y = cy % spacing; y < h; y += spacing) { ctx.moveTo(0,y); ctx.lineTo(w,y); }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, spacing*1.55, 0, 2*Math.PI);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(225,231,238,0.27)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx-3, cy); ctx.lineTo(cx+3, cy);
  ctx.moveTo(cx, cy-3); ctx.lineTo(cx, cy+3);
  ctx.stroke();
}

export class MotionRadar {
  private ink = document.createElement('canvas');
  private brush = this.ink.getContext('2d')!;
  private scale = 1;
  private ox = 0;
  private oy = 0;
  private previousTime = -Infinity;
  private gesture = -1;
  private source: Trail | null = null;
  private revision = -1;
  private previousAlpha = -1;

  draw(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, trail: Trail, now: number) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(w*dpr), height = Math.round(h*dpr);
    const resized = canvas.width !== width || canvas.height !== height ||
      this.ink.width !== width || this.ink.height !== height;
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
    const spanX = trail.maxX-trail.minX, spanY = trail.maxY-trail.minY;
    const visible = Math.hypot(spanX,spanY) >= 6 && alpha > 0;
    const dt = clamp(now-this.previousTime, 0, 100);
    this.previousTime = now;
    let updateInk = fresh || resized || this.revision !== trail.revision;
    if (visible) {
      // Ease into spare room before reaching the edge. Clamp a sudden flick into view
      // immediately, then settle into the remaining padding over about 100 ms.
      const aw = Math.max(1,w-2*MARGIN), ah = Math.max(1,h-2*MARGIN);
      const fit = Math.min(aw/Math.max(1,spanX), ah/Math.max(1,spanY));
      const target = Math.min(1,fit*0.84);
      const ease = now-trail.last < IDLE ? 1-Math.exp(-dt/95) : 0;
      const follow = (a: number, b: number) => Math.abs(a-b) < 0.0001 ? b : a+(b-a)*ease;
      const scale = Math.min(fit, follow(this.scale,target));
      const offset = (lo: number, hi: number, room: number, current: number) => {
        const lower = -room/2-lo*scale, upper = room/2-hi*scale;
        const centered = -(lo+hi)*scale/2;
        const weight = clamp((hi-lo)*scale/room*2-0.4,0,1);
        return clamp(follow(current,centered*weight),lower,upper);
      };
      const ox = offset(trail.minX,trail.maxX,aw,this.ox);
      const oy = offset(trail.minY,trail.maxY,ah,this.oy);
      updateInk ||= scale !== this.scale || ox !== this.ox || oy !== this.oy;
      this.scale = scale;
      this.ox = ox;
      this.oy = oy;
      if (updateInk) {
        this.brush.resetTransform();
        this.brush.clearRect(0,0,width,height);
        this.brush.setTransform(dpr*scale,0,0,dpr*scale,dpr*(w/2+ox),dpr*(h/2+oy));
        paintRibbon(this.brush,trail.path(),scale);
      }
    }
    if (!updateInk && alpha === this.previousAlpha) return;
    this.revision = trail.revision;
    this.previousAlpha = alpha;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    paintGrid(ctx,w,h);
    if (visible) {
      // Composite once so intersections, the cap and both colors fade together.
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = 'rgba(255,218,185,0.22)';
      ctx.shadowBlur = 3*dpr;
      ctx.drawImage(this.ink,0,0,w,h);
      ctx.restore();
    }
  }
}
