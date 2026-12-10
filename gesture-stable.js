// Stable pose arbitration, shared by camera and optional trained classifier.
export function isOpenPalm(h) {
  return !h.ok && !h.point && h.exts.filter(e=>e>=.48).length>=3 &&
    h.openness>=.48 && h.exts[0]>=.43 && (!h.pinch || h.pinchRatio>=.32);
}
export function choosePose(hs,spin,ml) {
  if (!hs.length) return "idle";
  if (hs.length===2 && hs.every(isOpenPalm)) return "scale";
  const h=hs[0];
  if(h.ok) return "ok";
  if(h.openness < .35 && h.exts.every(x=>x<.55)) return "fist";
  if(h.point) return "point";
  if(isOpenPalm(h)) return Math.abs(spin)>.4?"spin":"open";
  if(h.pinch) return "pinch";
  if(ml && ml.confidence>=.86 && ["fist","open","point","pinch","ok"].includes(ml.label)) return ml.label;
  return "idle";
}
export function settlePose(state,candidate,t) {
  if(candidate!==state.pending) {state.pending=candidate; state.since=t;}
  if(candidate!==state.mode && t-state.since >= (candidate==="ok"?130:candidate==="idle"?160:candidate==="point"?65:candidate==="spin"?45:90)) state.mode=candidate;
  return state.mode;
}
// Short-window angular motion, robust to individual frame jitter. Roll or palm yaw can drive rotation.
export function palmMotion(history,t,roll,yaw) {
  history.push({t,roll,yaw});
  while(history.length>1 && t-history[0].t>230) history.shift();
  if(history.length<2)return 0;
  const first=history[0],elapsed=t-first.t;
  if(elapsed<45)return 0;
  const wrap=d=>Math.atan2(Math.sin(d),Math.cos(d));
  const dr=wrap(roll-first.roll),dy=wrap(yaw-first.yaw);
  const delta=Math.abs(dr)>=Math.abs(dy)*.8?dr:dy*.8;
  if(Math.abs(delta)<.065 || Math.abs(delta)>1.5)return 0;
  return Math.max(-4.5,Math.min(4.5,-delta/Math.max(elapsed/1000,.065)*2.5));
}
export function interruptsWish(mode,candidate) {
  return mode===candidate && ["fist","open","spin","point","pinch","scale"].includes(mode);
}

// Score both the fingertip and its forward ray; clean mode does not require an exact hit.
export function selectPhotoTarget(items,x,y,dx,dy,radius,clean,stickyId) {
  const len=Math.hypot(dx,dy)||1; dx/=len;dy/=len;
  const scored=items.filter(p=>p.visible&&p.nx>=0&&p.nx<=1&&p.ny>=0&&p.ny<=1).map(p=>{
    const vx=p.x-x,vy=p.y-y,d=Math.hypot(vx,vy),along=vx*dx+vy*dy;
    const ray=Math.hypot(vx-dx*Math.max(0,Math.min(radius*2,along)),vy-dy*Math.max(0,Math.min(radius*2,along)));
    return {...p,d,score:Math.min(d,ray+radius*.12)+d*.10};
  }).sort((a,b)=>a.score-b.score);
  const sticky=scored.find(p=>p.id===stickyId);
  if(sticky&&(clean||sticky.score<=radius*1.35))return sticky;
  return scored.find(p=>p.score<=radius)|| (clean?scored[0]:undefined);
}

// A wish is an interruptible presentation, not a blocking gesture mode.
export function wishInterruption(state,candidate,t) {
  const valid=["fist","open","spin","point","pinch","scale"].includes(candidate);
  if(!valid){state.since=null;return false;}
  if(state.since===null)state.since=t;
  return t-state.since>=45;
}
// Each new pointing gesture advances the album, independent of screen coordinates.
export function nextPhotoRecord(records,lastId) {
  if(!records.length)return null;
  const i=records.findIndex(p=>p.id===lastId);
  return records[(i+1)%records.length];
}
