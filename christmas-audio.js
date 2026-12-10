// Short interactive chimes only; no background music.
// Web Audio only: no external tracks, no microphone, no network requests.
let ctx, master, enabled=true;
function tone(note,t,d,level=.11){
 if(!note || !ctx || !master)return;
 const hz=440*Math.pow(2,(note-69)/12);
 for(const [ratio,amp,decay] of [[1,1,1],[2,.20,.46],[3,.08,.23]]){
  const o=ctx.createOscillator(), g=ctx.createGain();o.type="sine";o.frequency.value=hz*ratio;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level*amp,t+.012);
  g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.09,d*decay));
  o.connect(g);g.connect(master);o.start(t);o.stop(t+Math.max(.09,d*decay)+.03);
 }
}
export async function startMusic(){
 if(!enabled)return false;
 try{
  if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;ctx=new C();master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination);}
  if(ctx.state!=="running")await ctx.resume();
  if(ctx.state!=="running")return false;
  master.gain.setTargetAtTime(.5,ctx.currentTime,.04);
  return true;
 }catch{return false;}
}
export function musicEnabled(){return enabled;}
export function setMusicEnabled(value){enabled=!!value;if(!enabled){if(master)master.gain.setTargetAtTime(.0001,ctx.currentTime,.03);return Promise.resolve(false);}return startMusic();}
export function playEffect(mode){
 if(!enabled||ctx?.state!=="running")return;
 const notes={fist:[60,67],open:[72,76,79],ok:[79,84,88],photo:[76,84]}[mode];if(!notes)return;
 notes.forEach((n,i)=>tone(n,ctx.currentTime+.02+i*.10,.55,.055));
}
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(ctx?.state==="running")ctx.suspend().catch(()=>{});}else if(enabled&&ctx)startMusic();});
