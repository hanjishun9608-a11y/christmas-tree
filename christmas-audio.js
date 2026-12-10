// Original music-box arrangement of the public-domain melody Silent Night (1818).
// Web Audio only: no external tracks, no microphone, no network requests.
let ctx, master, enabled=true, timer=null, next=0, step=0;
const melody=[
[67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3],
[74,2],[74,1],[71,3],[72,2],[72,1],[67,3],
[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],
[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],
[74,2],[74,1],[77,1.5],[74,.5],[71,1],[72,3],[76,3],
[72,1],[67,1],[64,1],[67,1.5],[65,.5],[62,1],[60,4],[0,2]];
const beat=.62;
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
function schedule(){
 if(!enabled || ctx?.state!=="running")return;
 if(next<ctx.currentTime)next=ctx.currentTime+.05;
 while(next<ctx.currentTime+.25){
  const [n,d]=melody[step];tone(n,next,Math.min(2,d*beat+.25),.09);
  if(n && step%4===0)tone(n-12,next,1.6,.035);
  next+=d*beat;step=(step+1)%melody.length;
 }
}
export async function startMusic(){
 if(!enabled)return false;
 try{
  if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;ctx=new C();master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination);}
  if(ctx.state!=="running")await ctx.resume();
  if(ctx.state!=="running")return false;
  master.gain.setTargetAtTime(.5,ctx.currentTime,.04);
  if(!timer){next=ctx.currentTime+.06;timer=setInterval(schedule,90);schedule();}
  return true;
 }catch{return false;}
}
export function musicEnabled(){return enabled;}
export function setMusicEnabled(value){enabled=!!value;if(!enabled){if(timer)clearInterval(timer);timer=null;if(master)master.gain.setTargetAtTime(.0001,ctx.currentTime,.03);return Promise.resolve(false);}return startMusic();}
export function playEffect(mode){
 if(!enabled||ctx?.state!=="running")return;
 const notes={fist:[60,67],open:[72,76,79],ok:[79,84,88],photo:[76,84]}[mode];if(!notes)return;
 notes.forEach((n,i)=>tone(n,ctx.currentTime+.02+i*.10,.55,.055));
}
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(timer)clearInterval(timer);timer=null;if(ctx?.state==="running")ctx.suspend().catch(()=>{});}else if(enabled&&ctx)startMusic();});
