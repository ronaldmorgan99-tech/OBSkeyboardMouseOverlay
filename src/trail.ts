export const IDLE = 240, HOLD = 250, FADE = 3000, LIMIT = 1024;
export type Point = {x:number; y:number; firing:boolean};
export class Trail {
  points: Point[] = [];
  last = -Infinity;
  extentX = 0;
  extentY = 0;
  private stride = 1;
  private count = 0;
  private tip: Point = {x:0,y:0,firing:false};
  add(dx:number, dy:number, time:number, firing:boolean): void {
    if (![dx,dy,time].every(Number.isFinite) || (!dx && !dy) || Math.abs(dx)>32768 || Math.abs(dy)>32768 || time<this.last) return;
    if (time-this.last >= IDLE) {
      this.tip = {x:0,y:0,firing};
      this.points = [this.tip];
      this.extentX = this.extentY = this.count = 0;
      this.stride = 1;
    }
    this.tip = {x:this.tip.x+dx,y:this.tip.y+dy,firing};
    this.extentX=Math.max(this.extentX,Math.abs(this.tip.x));
    this.extentY=Math.max(this.extentY,Math.abs(this.tip.y));
    this.last=time;
    if (++this.count % this.stride === 0) this.points.push(this.tip);
    if (this.points.length >= LIMIT) {
      this.points = this.points.filter((_,i)=>i%2===0);
      this.stride*=2;
    }
  }
  path(): Point[] {
    const last = this.points.at(-1);
    return last && last !== this.tip ? [...this.points,this.tip] : this.points;
  }
  opacity(now:number):number {
    return Math.max(0,Math.min(1,1-(now-this.last-IDLE-HOLD)/FADE));
  }
}
