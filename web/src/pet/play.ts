import page from "./room.html?raw";
import css from "./night.css?inline";
import wasm from "../wasm/chimera.wasm?url";
import { render, fit, alternatives, describe, example, rate, type Clip } from "./voice.ts";

document.title = "你听得出是它吗？ · Universal Throat";
document.documentElement.lang = "zh-CN";
document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#0e2025");
const sheet = document.createElement("style");
sheet.textContent = css;
document.head.append(sheet);
document.querySelector("#root")!.innerHTML = page;
const el = (s: string) => document.querySelector<HTMLElement>(s)!;
const phase = el("#phase"), title = el("h1"), story = el("#story");
const listen = el("#listen") as HTMLButtonElement;
const mine = el("#mine") as HTMLButtonElement;
const choices = el("#choices");
const shareExp = document.querySelector<HTMLAnchorElement>("#share-exp");
const input = el("input") as HTMLInputElement;
const room = el(".room");
const letters = ["A","B","C"];
let audio: AudioContext;
let modulePromise: Promise<WebAssembly.Module> | undefined;
let round: { sounds: AudioBuffer[]; answer: number; demo: boolean; used: number } | undefined;
let token = 0;
let frame = 0;
let active: AudioBufferSourceNode[] = [];
let revealed = false;

function loadModel() {
  return modulePromise ??= fetch(wasm).then(r => {
    if (!r.ok) throw new Error("猫声引擎没能加载，请重试。");
    return r.arrayBuffer();
  }).then(bytes => WebAssembly.compile(bytes)).catch(err => {
    modulePromise = undefined;
    throw err;
  });
}

function sound({pcm,sampleRate}: Clip) {
  const buffer = audio.createBuffer(1,pcm.length,sampleRate);
  buffer.getChannelData(0).set(pcm);
  return buffer;
}

function stop() {
  token++;
  cancelAnimationFrame(frame);
  for (const src of active) { src.onended=null; src.stop(); }
  active=[];
  room.classList.remove("voiced");
  listen.disabled=mine.disabled=false;
}

// Keep at most ten seconds per file and replay only a short reference centered near its loudest call.
async function decode(file: File): Promise<Clip> {
  if (file.size > 12_000_000) throw new Error("请选小于 12 MB 的短录音。");
  const buffer = await audio.decodeAudioData(await file.arrayBuffer());
  const sr=buffer.sampleRate;
  const pcm=new Float32Array(Math.min(10*sr,buffer.length));
  for(let channel=0;channel<buffer.numberOfChannels;channel++) {
    const data=buffer.getChannelData(channel);
    for(let i=0;i<pcm.length;i++) pcm[i]+=data[i]/buffer.numberOfChannels;
  }
  return {pcm,sampleRate:sr};
}

function reference(clip: Clip): Clip {
  const {pcm,sampleRate}=clip;
  const size=Math.min(pcm.length,Math.round(1.55*sampleRate));
  let energy=0, best=0, start=0;
  for(let i=0;i<pcm.length;i++) {
    energy+=pcm[i]**2;
    if(i>=size) energy-=pcm[i-size]**2;
    if(energy>best) {best=energy;start=Math.max(0,i+1-size);}
  }
  const part=pcm.slice(start,start+size);
  const gain=Math.min(8,.115/Math.sqrt(best/size));
  for(let i=0;i<size;i++) part[i]=.9*Math.tanh(gain*part[i])*Math.min(1,i/260,(size-i)/260);
  return {pcm:part,sampleRate};
}

function mixOrder() {
  const order=[0,1,2];
  for(let i=2;i>0;i--) {
    const k=Math.floor(Math.random()*(i+1));
    [order[k],order[i]]=[order[i],order[k]];
  }
  return order;
}

function perform() {
  const r=round!;
  const id=token;
  listen.disabled=true;
  choices.hidden=true;
  listen.textContent="正在唱…";
  const times:number[]=[];
  let start=audio.currentTime+.055;
  for(const buffer of r.sounds) {
    const src=audio.createBufferSource();
    src.buffer=buffer;
    src.connect(audio.destination);
    src.start(start);
    times.push(start);
    start+=buffer.duration+.34;
    active.push(src);
  }
  let last=-1;
  function draw() {
    if(token!==id) return;
    const t=audio.currentTime;
    let i=0;
    while(i+1<times.length && times[i+1]<=t) i++;
    if(i!==last){
      phase.textContent=i ? "同一段旋律　/　"+i+" OF 3" : r.demo ? "合成示例　/　先听一声" : "你的录音　/　先听一声";
      title.textContent=i ? "第 "+letters[i-1]+" 声" : "记住这一声。";
      story.textContent=i ? "A、B、C 里，哪一声最像刚才那只猫？" : "接下来听三遍同一段旋律，最后再选。";
      last=i;
    }
    const buffer=r.sounds[i];
    const samples=buffer.getChannelData(0);
    const p=Math.max(0,Math.floor((t-times[i])*buffer.sampleRate));
    let energy=0;
    for(let k=0;k<500;k+=4) energy+=(samples[p+k]??0)**2;
    room.classList.toggle("voiced",energy>.01);
    room.style.setProperty("--jaw",String(Math.min(1.12,.08+Math.sqrt(energy)*.51)));
    frame=requestAnimationFrame(draw);
  }
  active.at(-1)!.onended=()=>{
    if(id!==token) return;
    stop();
    phase.textContent=r.demo ? "合成示例　/　听完了" : "你的录音　/　采用 "+r.used+" 段";
    title.textContent="你选哪一声？";
    story.textContent="哪一声最像刚才那只猫？凭第一感觉选就好。";
    choices.hidden=false;
    listen.textContent="▶　再听一遍";
  };
  draw();
}

async function start(files?:File[]) {
  stop();
  const id=token;
  const newRound=!!files || !round || revealed;
  revealed=false;
  choices.hidden=true;
  if(shareExp) shareExp.hidden=true;
  listen.disabled=mine.disabled=true;
  listen.textContent="正在准备…";
  try {
    audio ??= new AudioContext();
    await audio.resume();
    if(newRound) {
      const engine=await loadModel();
      if(id!==token)return;
      if(files && files.length>5) throw new Error("一次最多选 5 段录音。");
      if(files || !round) {
        round=undefined;
        const clips:Clip[]=[];
        if(files) {
          for(const file of files) {
            const c=await decode(file);
            if(describe(c)) clips.push(c);
          }
        } else {
          clips.push({pcm:render(engine,example,[[0,.88]]),sampleRate:rate});
        }
        if(id!==token)return;
        phase.textContent=files ? "只在本机处理" : "合成示例";
        story.textContent="正在给三副猫嗓子排练同一段旋律。";
        await new Promise(resolve=>setTimeout(resolve,20));
        if(id!==token)return;
        const {profile,used}=fit(engine,clips);
        const singers=[profile,...alternatives(profile)];
        const order=mixOrder();
        const voices=order.map(i=>sound({pcm:render(engine,singers[i]),sampleRate:rate}));
        round={demo:!files,used,sounds:[sound(reference(clips[0])),...voices],answer:order.indexOf(0)};
      } else {
        const prior=round;
        const order=mixOrder();
        round={...prior,sounds:[prior.sounds[0],...order.map(i=>prior.sounds[i+1])],answer:order.indexOf(prior.answer)};
      }
    }
    if(id===token) perform();
  } catch(err) {
    if(id!==token) return;
    stop();
    phase.textContent="猫声盲听实验";
    story.textContent=err instanceof Error && /[\u4e00-\u9fff]/.test(err.message)
      ? err.message : "无法读取声音，请换一段短的 WAV 或 MP3 录音试试。";
    title.textContent="再听听看。";
    listen.textContent="▶　听合成示例";
    round=undefined;
  }
}

[...choices.querySelectorAll("button")].forEach((button,i)=>button.onclick=()=>{
  if(!round || choices.hidden)return;
  revealed=true;
  const right=letters[round.answer];
  phase.textContent=round.demo ? "合成示例　/　揭晓" : "你的录音　/　揭晓";
  title.textContent="拟合的是 "+right+" 声。";
  story.textContent=(i===round.answer ? "你选中了。":i===3?"听不出来也很有用。":"你选的是 "+letters[i]+" 声。")+
    "这轮只比较模型拟合和两种音色变化，还不能证明能认出某一只猫。";
  choices.hidden=true;
  if(shareExp) shareExp.hidden=false;
  listen.textContent="▶　打乱顺序再听";
});
listen.onclick=()=>void start();
mine.onclick=()=>input.click();
input.onchange=()=>{
  const files=Array.from(input.files??[]);
  input.value="";
  if(files.length) void start(files);
};
document.addEventListener("visibilitychange",()=>{
  if(document.hidden && listen.disabled) { stop(); listen.textContent="▶　重新听"; }
});
void loadModel().catch(()=>{});
