import {useEffect,useRef,type RefObject} from 'react';
import type {Trail} from './trail';
import {MotionRadar} from './motion-radar';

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
export function MouseTrail({source}: {source: RefObject<Trail>}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const radar = new MotionRadar();
    let frame: number;
    const render = (now: number) => {
      radar.draw(canvas, ctx, source.current, now);
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [source]);
  return <canvas ref={ref} aria-label="Mouse movement trail" className="absolute inset-0 h-full w-full pointer-events-none" />;
}
