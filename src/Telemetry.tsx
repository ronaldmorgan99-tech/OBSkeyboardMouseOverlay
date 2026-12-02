import {useEffect,useRef,type RefObject} from 'react';
import {Trail,IDLE} from './trail';

export const WEAPONS = {
  weapon_ak47: ['AK-47','M5 14h17l9 3 29-1 5-4h5v4h25v3H72l-4 7H51l-2 5 8 13-8 1-8-9-3-10h-5l-3 10h-6l2-14H15L5 27z'],
  weapon_m4a1: ['M4A4','M4 14h14l3 3h15v-4h5v-3h13v3h12l3 3h16v-4h4v4h7v3H79l-6 6H58l-1 8 4 7-7 2-7-12v-5h-7l-4 12h-5l2-14H20l-2 5H8L4 23z'],
  weapon_m4a1_silencer: ['M4A1-S','M4 15h14l3 3h15v-4h6v-3h9v3h16l3 4h12v-4h15v9H82v-2H68l-3 5H55l1 13h-7l-4-13h-6l-4 11h-5l2-13H20l-2 5H8L4 24z'],
} as const;
export type WeaponName = keyof typeof WEAPONS;
export function weaponName(value:unknown):WeaponName|null {
  return typeof value==='string' && Object.hasOwn(WEAPONS,value) ? value as WeaponName : null;
}
export function WeaponBadge({weapon}:{weapon:WeaponName|null}) {
  if (!weapon) return null;
  const [label,path]=WEAPONS[weapon];
  return <div className="mt-4 rounded-lg border border-white/20 bg-black/70 px-3 py-1 text-center text-yellow-300" data-testid="weapon">
    <svg className="mx-auto h-10 w-28" viewBox="0 0 100 52" role="img" aria-label={label}><path fill="currentColor" d={path}/></svg>
    <span className="text-[10px] font-bold tracking-widest">{label}</span>
  </div>;
}
export function MouseTrail({source,color}:{source:RefObject<Trail>;color:string}) {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current!;
    const ctx=canvas.getContext('2d');
    if(!ctx) return;
    let frame=0, previousLast=-Infinity;
    let scale=1;
    const render=(now:number)=>{
      const dpr=Math.min(2,window.devicePixelRatio||1);
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(w && h) {
        if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)) {
          canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
        }
        ctx.setTransform(dpr,0,0,dpr,0,0);
        ctx.clearRect(0,0,w,h);
        const tr=source.current;
        const alpha=tr.opacity(now);
        if(alpha>0) {
          if(tr.last<previousLast || tr.last-previousLast>=IDLE) scale=1;
          const next=Math.min(1,Math.max(1,w/2-7)/Math.max(1,tr.extentX),Math.max(1,h/2-7)/Math.max(1,tr.extentY));
          const target=next===1 ? 1 : next*.86;
          // Ease toward additional padding, with a hard limit to keep fresh input visible.
          scale=Math.min(next,scale+(target-scale)*.25);
          const points=tr.path(), fit=scale;
          ctx.globalAlpha=alpha;
          ctx.lineWidth=2;
          ctx.lineCap='round';
          const xy=(p:{x:number;y:number})=>[w/2+p.x*fit,h/2+p.y*fit] as const;
          for(let i=1;i<points.length;i++){
            ctx.strokeStyle=points[i].firing?'#fb7185':color;
            ctx.beginPath(); ctx.moveTo(...xy(points[i-1]));ctx.lineTo(...xy(points[i]));ctx.stroke();
          }
          const last=points.at(-1);
          if(last){
            ctx.fillStyle=last.firing?'#fb7185':color;
            ctx.beginPath();ctx.arc(...xy(last),3,0,Math.PI*2);ctx.fill();
          }
          ctx.globalAlpha=1;
        }
        previousLast=tr.last;
      }
      frame=requestAnimationFrame(render);
    };
    frame=requestAnimationFrame(render);
    return ()=>cancelAnimationFrame(frame);
  },[source,color]);
  return <canvas ref={ref} aria-label="Mouse movement trail" className="absolute inset-0 h-full w-full pointer-events-none" />;
}
