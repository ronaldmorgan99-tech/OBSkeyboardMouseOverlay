export const IDLE = 240, HOLD = 220, FADE = 600, LIMIT = 1024;
export type Point = {x: number; y: number; firing: boolean};

// Distance to the finite chord protects reversals as well as right-angle turns.
function chordError(a: Point, b: Point, c: Point) {
  const dx = c.x - a.x, dy = c.y - a.y;
  const u = Math.max(0, Math.min(1, ((b.x-a.x)*dx + (b.y-a.y)*dy) / (dx*dx + dy*dy || 1)));
  return (b.x-a.x-u*dx)**2 + (b.y-a.y-u*dy)**2;
}

function compact(points: Point[]): Point[] {
  const candidates: {index: number; error: number}[] = [];
  for (let i = 1; i < points.length - 1; i++) {
    // The color of an edge belongs to its destination. Never merge across a button change.
    if (points[i].firing === points[i+1].firing) {
      candidates.push({index: i, error: chordError(points[i-1], points[i], points[i+1])});
    }
  }
  candidates.sort((a,b) => a.error - b.error);
  const drop = new Set<number>();
  const budget = LIMIT / 4;
  for (const {index} of candidates) {
    if (!drop.has(index-1) && !drop.has(index+1)) drop.add(index);
    if (drop.size === budget) break;
  }
  const kept = points.filter((_,i) => !drop.has(i));
  // A gesture made almost entirely of color changes can exhaust the budget.
  // Retire its oldest edges without inventing a shortcut across the missing data.
  return kept.slice(Math.max(0, budget - drop.size));
}

export class Trail {
  points: Point[] = [];
  last = -Infinity;
  minX = 0;
  maxX = 0;
  minY = 0;
  maxY = 0;
  gesture = 0;
  revision = 0;

  get extentX() { return Math.max(-this.minX, this.maxX); }
  get extentY() { return Math.max(-this.minY, this.maxY); }

  add(dx: number, dy: number, time: number, firing: boolean): void {
    if (![dx, dy, time].every(Number.isFinite) || (!dx && !dy) ||
        Math.abs(dx) > 32768 || Math.abs(dy) > 32768 || time < this.last) return;
    if (time - this.last >= IDLE) {
      this.points = [{x: 0, y: 0, firing}];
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
    this.points.push({x, y, firing});
    this.revision++;
    if (this.points.length > LIMIT) this.points = compact(this.points);
  }

  path() { return this.points; }
  opacity(now: number): number {
    return Math.max(0, Math.min(1, 1 - (now - this.last - IDLE - HOLD) / FADE));
  }
}
