// Stable pose arbitration, shared by camera and optional trained classifier.
export function choosePose(hs,spin,ml) {
  if (!hs.length) return "idle";
  if (hs.length === 2 && hs.every(h => h.openness > .62 && !h.ok && !h.pinch && !h.point)) return "scale";
  if (ml && ml.confidence >= .80 && ["fist","open","point","pinch","ok"].includes(ml.label)) return ml.label;
  const h=hs[0];
  if(h.ok) return "ok";
  if(h.openness < .30 && h.exts.every(x=>x<.48)) return "fist";
  if(h.point) return "point";
  if(h.pinch) return "pinch";
  if(h.openness > .62) return Math.abs(spin) > .52 ? "spin" : "open";
  return "idle";
}
export function settlePose(state,candidate,t) {
  if(candidate!==state.pending) {state.pending=candidate; state.since=t;}
  if(candidate!==state.mode && t-state.since >= (candidate==="ok"?160:candidate==="idle"?160:candidate==="point"?65:candidate==="spin"?70:90)) state.mode=candidate;
  return state.mode;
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
