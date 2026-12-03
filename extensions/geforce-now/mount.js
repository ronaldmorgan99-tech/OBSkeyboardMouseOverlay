function mountCS2MouseTrail(frameOnly) {
  if (location.origin!=='https://play.geforcenow.com') return false;
  const key='__cs2GfnLocalTrailStop';
  if ((window===top)===frameOnly) return false;
  if(frameOnly){
    let topEnabled=false;
    try {topEnabled=top.document.documentElement.dataset.cs2GfnTrailEnabled==='1';} catch {return false;}
    if(!topEnabled){self[key]?.();return false;}
    if(self[key])return true;
  }else{
    if(self[key]){self[key]();return false;}
    document.documentElement.dataset.cs2GfnTrailEnabled='1';
  }
  let enabled=true;
  const host=document.createElement('div');
  host.dataset.cs2GfnTrail='1';host.setAttribute('aria-hidden','true');
  host.style.cssText='all:initial!important;position:fixed!important;left:16px!important;bottom:18px!important;display:block!important;pointer-events:none!important;z-index:2147483647!important;width:180px!important;height:118px!important';
  const root=host.attachShadow({mode:'closed'});
  const panel=document.createElement('div');
  panel.style.cssText='box-sizing:border-box;background:#0c0d11df;border:1px solid #facc1555;border-radius:12px;width:180px;padding:8px;color:#f5ebd8;font:600 11px system-ui;text-align:center';
  const label=document.createElement('div');label.textContent='CS2 mouse · click game to start';
  const canvas=document.createElement('canvas');canvas.width=324;canvas.height=168;
  canvas.style.cssText='margin:5px 0 0;width:162px;height:84px;border-radius:6px;background:#ffffff0a;display:block';
  panel.append(label,canvas);root.append(panel);
  const ctx=canvas.getContext('2d');
  const ctrl=new AbortController(), opts={capture:true,passive:true,signal:ctrl.signal};
  const {Trail, MotionRadar} = CS2MotionRadar;
  const radar = new MotionRadar();
  let trail=new Trail(), raf=0, locked=false;
  function place(){
    const fullscreen=document.fullscreenElement;
    // Native video/canvas fullscreen cannot paint arbitrary HTML as descendants.
    const unavailable=fullscreen&&['VIDEO','CANVAS','IFRAME'].includes(fullscreen.tagName);
    if(unavailable){ host.remove();return; }
    const parent=fullscreen||document.body||document.documentElement;
    if(host.parentElement!==parent)parent.appendChild(host);
  }
  function active(){return enabled&&document.hasFocus()&&!document.hidden&&!!document.pointerLockElement;}
  function state(){
    const now=active();
    if(now!==locked){trail=new Trail();locked=now;}
    label.textContent=now?'CS2 mouse · pink on left click':'CS2 mouse · click game to start';
    if(frameOnly&&!now)host.style.setProperty('display','none','important');
    else host.style.setProperty('display','block','important');
  }
  function move(e){if(!e.isTrusted||!active())return;trail.add(e.movementX,e.movementY,performance.now(),(e.buttons&1)===1);}
  function render(now){
    state();
    if (ctx) radar.draw(canvas,ctx,trail,now);
    raf=requestAnimationFrame(render);
  }
  function reset(){trail=new Trail();locked=false;state();}
  function cleanup(){enabled=false;ctrl.abort();cancelAnimationFrame(raf);host.remove();if(!frameOnly)delete document.documentElement.dataset.cs2GfnTrailEnabled;delete self[key];}
  self[key]=cleanup;
  document.addEventListener('mousemove',move,opts);
  document.addEventListener('pointerlockchange',reset,opts);
  document.addEventListener('visibilitychange',reset,opts);
  document.addEventListener('fullscreenchange',()=>{place();reset();},opts);
  window.addEventListener('blur',reset,opts);
  window.addEventListener('pagehide',cleanup,opts);
  place();state();raf=requestAnimationFrame(render);
  return true;
}
