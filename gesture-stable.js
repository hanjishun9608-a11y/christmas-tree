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
  if(candidate!==state.mode && t-state.since >= (candidate==="spin"?120: candidate==="idle"?300:250)) state.mode=candidate;
  return state.mode;
}
