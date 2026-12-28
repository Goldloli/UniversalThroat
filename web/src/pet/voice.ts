/** Local comparison experiment. Keep only summaries for fitting. No recorded samples enter render(). */
export const rate = 48000;
export type Profile = { pitch: number; mouth: number; vowel: number; nasal: number; purr: number; glide: number };
export type Clip = { pcm: Float32Array; sampleRate: number };
type Wasm = { memory: WebAssembly.Memory } & Record<string, (...args: number[]) => number>;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b));
const median = (a: number[]) => a.sort((a,b) => a-b)[Math.floor(a.length/2)];
const note = (semitones: number) => 2 ** (semitones / 12);

// Characterize a few stable, periodic frames per clip. Ignore quiet and unvoiced frames.
// The 12 kHz analysis signal is temporary. Only median pitch and spectral shape leave this function.
export function describe({pcm, sampleRate}: Clip) {
  const n = Math.floor(Math.min(pcm.length / sampleRate, 10) * 12000);
  const s = new Float32Array(n);
  let peak = 0, dc = 0;
  for (let i = 0; i < n; i++) {
    const lo = Math.floor(i * sampleRate / 12000);
    const hi = Math.min(pcm.length, Math.max(lo + 1, Math.floor((i+1) * sampleRate / 12000)));
    let v = 0;
    for (let j = lo; j < hi; j++) v += pcm[j];
    v /= hi - lo;
    dc += .035 * (v - dc);
    s[i] = v - dc;
    peak = Math.max(peak, Math.abs(s[i]));
  }
  const frames: number[][] = [];
  for (let p = 0; p + 440 <= n; p += 216) {
    let power = 0, diff = 0, second = 0;
    for (let j = p; j < p + 360; j++) {
      power += s[j] ** 2;
      diff += (s[j+1]-s[j]) ** 2;
      second += (s[j+2] - 2*s[j+1] + s[j]) ** 2;
    }
    if (power < 360 * Math.max(.001, .075 * peak) ** 2) continue;
    const corr = new Float64Array(70);
    let best = 0;
    for (let lag=6; lag<70; lag++) {
      let dot=0, other=0;
      for (let j=p; j<p+360; j++) {
        dot += s[j] * s[j+lag];
        other += s[j+lag] ** 2;
      }
      corr[lag] = dot / Math.sqrt(other * power);
      best = Math.max(best, corr[lag]);
    }
    if (best < .62) continue;
    for (let k=7; k<=68; k++) {
      if (corr[k] < Math.max(.62, .86*best) || corr[k-1] >= corr[k] || corr[k+1] > corr[k]) continue;
      const tau = k + .5 * (corr[k-1]-corr[k+1]) / (corr[k-1]-2*corr[k]+corr[k+1]);
      const f0 = 12000 / tau;
      if (f0 >= 180 && f0 <= 1550) {
        frames.push([f0, Math.log(diff/power), Math.log(second/diff), 1-corr[k]]);
      }
      break;
    }
  }
  if (frames.length < 6) return null;
  return { hz: median(frames.map(f=>f[0])), tilt: median(frames.map(f=>f[1])),
    edge: median(frames.map(f=>f[2])), noise: median(frames.map(f=>f[3])) };
}

// All candidates share these intervals, durations and final loudness. Match register across candidates to avoid handing the answer away.
export const tune = [[0,.39],[3,.31],[7,.48],[5,.29],[0,.72]];
export const example: Profile = {pitch:560, mouth:.85, vowel:.34, nasal:.21, purr:.06, glide:.22};

export function render(module: WebAssembly.Module, profile: Profile, score=tune) {
  const x = new WebAssembly.Instance(module).exports as unknown as Wasm;
  const h = x.engine_new(rate);
  try {
    const config = new TextEncoder().encode(JSON.stringify({id:"cat", params:{
      pitch:profile.pitch, mouth:.04, vowel:.1, purr:profile.purr, nasal:.75, pressure:10.6,
    }}));
    const ptr = x.chimera_alloc(config.length);
    new Uint8Array(x.memory.buffer,ptr,config.length).set(config);
    const status = x.engine_set_creature(h,ptr,config.length);
    x.chimera_free(ptr,config.length);
    if (status) throw new Error("Cat model unavailable");
    const info = JSON.parse(new TextDecoder().decode(new Uint8Array(x.memory.buffer,x.chimera_result_ptr(),x.chimera_result_len())));
    const idx = Object.fromEntries(info.params.map((name:string,i:number)=>[name,i]));
    const pcm = new Float32Array(Math.ceil((.15+score.reduce((sum,[,d])=>sum+d,0))*rate));
    let pos = 0;
    const block = (n:number) => {
      const at = x.engine_render(h,n);
      pcm.set(new Float32Array(x.memory.buffer,at,n),pos);
      pos += n;
    };
    for (const [step, length] of score) {
      const start = pos, end = start + Math.round(length*rate);
      while (pos < end) {
        const t=(pos-start)/(end-start);
        const open = Math.min(1,t*4.8, (1-t)*2.7);
        const bend = 1 + profile.glide * (Math.sin(Math.PI * t**.72) - .70);
        x.engine_creature_param(h,idx.pitch,clamp(profile.pitch*note(step)*bend,180,1580));
        x.engine_creature_param(h,idx.mouth,.045 + profile.mouth*open);
        x.engine_creature_param(h,idx.nasal,profile.nasal*open + (1-open)*.82);
        x.engine_creature_param(h,idx.vowel,clamp(profile.vowel + (t-.43)*.69,.04,.96));
        x.engine_set_gate(h,Math.min(1,t*10, Math.max(0,(.92-t)*7)));
        block(Math.min(128,end-pos));
      }
    }
    x.engine_set_gate(h,0);
    while (pos < pcm.length) block(Math.min(128,pcm.length-pos));
    let sum=0;
    for (const x of pcm) sum += x*x;
    if (!(sum>1e-12)) throw new Error("No voiced output");
    const scale = .146 / Math.sqrt(sum/pcm.length);
    for (let i=0;i<pcm.length;i++) pcm[i]=.87*Math.tanh(pcm[i]*scale);
    return pcm;
  } finally { x.engine_free(h); }
}

const shapes = [
  [.88,.32,.14,.02], [.40,.77,.52,.12], [.61,.45,.31,.28],
  [.84,.57,.13,.08], [.58,.22,.42,.06], [.47,.65,.52,.31],
  [.89,.39,.31,.18], [.51,.52,.22,.05], [.73,.68,.36,.04],
];

// A coarse search over actual model outputs. These are perceptual controls, not anatomical estimates.
export function fit(module: WebAssembly.Module, clips: Clip[]) {
  const obs = clips.map(describe).filter(v=>v!==null);
  if (!obs.length) throw new Error("没听清。换一段单只猫的叫声试试，尽量避开说话声和音乐。");
  const hz = median(obs.map(x=>x.hz));
  const tilt = median(obs.map(x=>x.tilt)), edge = median(obs.map(x=>x.edge));
  const noise = median(obs.map(x=>x.noise));
  let best = Infinity, result: Profile | undefined;
  for (const [mouth,vowel,nasal,purr] of shapes) {
    const p={pitch:clamp(hz,280,925), mouth,vowel,nasal,purr,glide:.20};
    const sim=describe({pcm:render(module,p,[[0,.48]]),sampleRate:rate});
    if (!sim) continue;
    const distance = (tilt-sim.tilt)**2 + .7*(edge-sim.edge)**2 +
      2*Math.log(hz/sim.hz)**2 + 2*(noise-sim.noise)**2;
    if (distance < best) {
      best=distance;
      result={...p,pitch:clamp(p.pitch*hz/sim.hz,280,925)};
    }
  }
  if (!result) throw new Error("这次没能匹配到稳定的猫声，请再试一段。");
  return {profile:result, used:obs.length};
}

export function alternatives(p: Profile): Profile[] {
  return [
    {...p,mouth:.34,nasal:.66,vowel:.79,purr:.34,glide:.34},
    {...p,mouth:.94,nasal:.09,vowel:.15,purr:.02,glide:.10},
  ];
}
