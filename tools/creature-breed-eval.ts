/**
 * 15-Breed Mainstream Dog (8) & Cat (7) Physical & Closed-Loop Cloning Verification Matrix.
 *
 * Tests:
 *   1. Physical formant / centroid separation across body sizes (Chihuahua -> Mastiff, Kitten -> Maine Coon)
 *   2. Loudness balance & stability (peak in [0.08, 1.00], 0 NaNs)
 *   3. Closed-loop cloning recovery: tractScale r, pitchScale r, F0 err %, Envelope r, LTAS MAE
 *   4. Cross-breed acoustic Top-1 / Top-2 discrimination (same-call AND unseen held-out call transfer!)
 *
 * Usage:
 *   bun tools/creature-breed-eval.ts [--no-biocavity]
 */

import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { resolve } from "node:path";
import { breedsForSpecies, type BreedPreset } from "../web/src/ui/creatureBreeds.ts";
import { extractAnimalClone, resampleTo24k, type CloneSpeciesId } from "../web/src/ui/creatureCloneDsp.ts";
import type { CallKey, CreatureBodyProfile } from "../web/src/wasm/types.ts";

const ROOT = resolve(import.meta.dir, "..");
const WASM_PATH = resolve(ROOT, "web/src/wasm/chimera.wasm");
const BIOCAV_PATH = resolve(ROOT, "web/public/data/bio-cavity.chbc.gz");
const SR = 48000;
const useBioCavity = !process.argv.includes("--no-biocavity");

type Proc = {
  port: { onmessage: ((e: { data: unknown }) => void) | null };
  process: (i: unknown, o: Float32Array[][]) => boolean;
};

let cachedCtor: (new (o: unknown) => Proc) | null = null;
let cachedWasm: WebAssembly.Module | null = null;
let cachedBioBytes: Uint8Array | null = null;

async function createWorklet() {
  if (!cachedWasm) cachedWasm = await WebAssembly.compile(readFileSync(WASM_PATH));
  if (useBioCavity && !cachedBioBytes && existsSync(BIOCAV_PATH)) {
    cachedBioBytes = new Uint8Array(gunzipSync(readFileSync(BIOCAV_PATH)));
  }
  if (!cachedCtor) {
    const g = globalThis as Record<string, unknown>;
    g.sampleRate = SR;
    g.AudioWorkletProcessor = class {
      port = { onmessage: null as unknown, postMessage: () => {} };
    };
    g.registerProcessor = (_name: string, ctor: typeof cachedCtor) => (cachedCtor = ctor);
    // @ts-expect-error cache-busting query for standalone eval harness
    await import("../web/src/worklet/processor.ts?creature-breed-eval");
  }
  const proc = new cachedCtor!({ processorOptions: { module: cachedWasm } });
  const send = (data: unknown) => proc.port.onmessage!({ data });
  if (useBioCavity && cachedBioBytes) {
    send({ type: "bioCavityWeights", bytes: cachedBioBytes });
    send({ type: "bioCavityEnabled", on: true });
  }
  const renderSec = (sec: number): Float32Array => {
    const blocks = Math.ceil((sec * SR) / 128);
    const out = new Float32Array(blocks * 128);
    const chunk = new Float32Array(128);
    for (let b = 0; b < blocks; b++) {
      proc.process([], [[chunk]]);
      out.set(chunk, b * 128);
    }
    return out;
  };
  return { send, renderSec };
}

async function renderBuiltIn(sp: CloneSpeciesId, callId: string, sec: number, body: CreatureBodyProfile): Promise<Float32Array> {
  const { send, renderSec } = await createWorklet();
  send({ type: "creature", id: sp });
  send({ type: "creatureBody", profile: body });
  send({ type: "call", id: callId });
  return renderSec(sec);
}

async function renderCustom(
  sp: CloneSpeciesId,
  body: CreatureBodyProfile,
  call: { keys: CallKey[]; pitchRef: number; duration: number },
): Promise<Float32Array> {
  const { send, renderSec } = await createWorklet();
  send({ type: "creature", id: sp });
  send({ type: "creatureBody", profile: body });
  send({ type: "customCall", id: "eval", keys: call.keys, pitchRef: call.pitchRef });
  return renderSec(call.duration + 0.35);
}

function fftRadix2(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (-2 * Math.PI) / len;
    const wRe = Math.cos(ang);
    const wIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cRe = 1;
      let cIm = 0;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + half] * cRe - im[i + j + half] * cIm;
        const vIm = re[i + j + half] * cIm + im[i + j + half] * cRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nRe = cRe * wRe - cIm * wIm;
        cIm = cRe * wIm + cIm * wRe;
        cRe = nRe;
      }
    }
  }
}

function measureSig(wav48: Float32Array, sp: CloneSpeciesId) {
  let peak = 0;
  let finite = true;
  for (let i = 0; i < wav48.length; i++) {
    const v = wav48[i];
    if (!Number.isFinite(v)) finite = false;
    const a = Math.abs(v);
    if (a > peak) peak = a;
  }
  const x = resampleTo24k(wav48, SR);
  const ext = extractAnimalClone(wav48, SR, sp);
  const nFft = 1024;
  const hop = 240;
  const hann = new Float32Array(nFft);
  for (let i = 0; i < nFft; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (nFft - 1)));
  const nF = Math.max(1, Math.floor(Math.max(1, x.length - nFft) / hop) + 1);
  const re = new Float32Array(nFft);
  const im = new Float32Array(nFft);
  const half = nFft >> 1;
  const binHz = 24000 / nFft;
  const bandEdges = [
    [60, 220],
    [220, 580],
    [580, 1450],
    [1450, 3300],
    [3300, 6400],
    [6400, 11200],
  ];
  const ltasPow = new Float64Array(6);
  let wSum = 0;
  const env = new Float32Array(nF);
  for (let fi = 0; fi < nF; fi++) {
    const s0 = fi * hop;
    let e = 0;
    for (let k = 0; k < nFft; k++) {
      const s = s0 + k < x.length ? x[s0 + k] : 0;
      e += s * s;
      re[k] = s * hann[k];
      im[k] = 0;
    }
    const r = Math.sqrt(e / nFft);
    env[fi] = r;
    const w = r * r;
    if (w > 1e-6) {
      fftRadix2(re, im);
      wSum += w;
      for (let bi = 0; bi < 6; bi++) {
        const bLo = Math.max(1, Math.floor(bandEdges[bi][0] / binHz));
        const bHi = Math.min(half, Math.ceil(bandEdges[bi][1] / binHz));
        let bp = 0;
        for (let b = bLo; b <= bHi; b++) bp += re[b] * re[b] + im[b] * im[b];
        ltasPow[bi] += w * (bp / Math.max(1, bHi - bLo + 1));
      }
    }
  }
  const ltas6 = [0, 0, 0, 0, 0, 0];
  let meanDb = 0;
  for (let bi = 0; bi < 6; bi++) {
    ltas6[bi] = 10 * Math.log10(ltasPow[bi] / Math.max(1e-12, wSum) + 1e-12);
    meanDb += ltas6[bi];
  }
  meanDb /= 6;
  for (let bi = 0; bi < 6; bi++) ltas6[bi] -= meanDb;
  return {
    peak,
    finite,
    f0: ext.diagnostics.medianF0Hz,
    centroid: ext.diagnostics.centroidHz,
    ltas6,
    env,
    ext,
  };
}

function pearson(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    const xa = a[i] - ma;
    const xb = b[i] - mb;
    num += xa * xb;
    da += xa * xa;
    db += xb * xb;
  }
  return da > 1e-12 && db > 1e-12 ? num / Math.sqrt(da * db) : 0;
}

function bestLagEnvR(a: Float32Array, b: Float32Array): number {
  let best = -1;
  for (let lag = -15; lag <= 15; lag++) {
    const a0 = Math.max(0, -lag);
    const b0 = Math.max(0, lag);
    const n = Math.min(a.length - a0, b.length - b0);
    if (n < 6) continue;
    const r = pearson(Array.from(a.subarray(a0, a0 + n)), Array.from(b.subarray(b0, b0 + n)));
    if (r > best) best = r;
  }
  return best;
}

function sigDist(a: { f0: number; centroid: number; ltas6: number[] }, b: { f0: number; centroid: number; ltas6: number[] }): number {
  const dF0 = Math.abs(Math.log2(Math.max(20, a.f0) / Math.max(20, b.f0))) * 10.0;
  const dCent = Math.abs(Math.log2(Math.max(100, a.centroid) / Math.max(100, b.centroid))) * 6.0;
  let dLtas = 0;
  for (let i = 0; i < 6; i++) dLtas += Math.abs(a.ltas6[i] - b.ltas6[i]);
  dLtas /= 6;
  return dF0 + dCent + dLtas;
}

async function evalSpecies(sp: CloneSpeciesId, evalCall: string, evalDur: number, heldOutCall: string, heldOutDur: number) {
  const breeds: BreedPreset[] = breedsForSpecies(sp);
  console.log(`\n=== ${sp.toUpperCase()} (${breeds.length} Mainstream Breeds, BioCavity=${useBioCavity}) ===`);

  const refSigs: Array<ReturnType<typeof measureSig> & { breed: BreedPreset }> = [];
  const recSigs: Array<ReturnType<typeof measureSig> & { breed: BreedPreset }> = [];
  const heldRefSigs: Array<ReturnType<typeof measureSig> & { breed: BreedPreset }> = [];
  const heldClonedSigs: Array<ReturnType<typeof measureSig> & { breed: BreedPreset }> = [];

  for (const b of breeds) {
    const refWav = await renderBuiltIn(sp, evalCall, evalDur, b.body);
    const refSig = measureSig(refWav, sp);
    const ext = refSig.ext;
    const recWav = await renderCustom(sp, ext.body, ext.call);
    const recSig = measureSig(recWav, sp);

    // Held-out cross-call transfer: apply cloned body to an UNSEEN built-in call
    const heldRefWav = await renderBuiltIn(sp, heldOutCall, heldOutDur, b.body);
    const heldClonedWav = await renderBuiltIn(sp, heldOutCall, heldOutDur, ext.body);
    const heldRefSig = measureSig(heldRefWav, sp);
    const heldClonedSig = measureSig(heldClonedWav, sp);

    refSigs.push({ ...refSig, breed: b });
    recSigs.push({ ...recSig, breed: b });
    heldRefSigs.push({ ...heldRefSig, breed: b });
    heldClonedSigs.push({ ...heldClonedSig, breed: b });

    let ltasMae = 0;
    for (let i = 0; i < 6; i++) ltasMae += Math.abs(refSig.ltas6[i] - recSig.ltas6[i]);
    ltasMae /= 6;
    const f0Err = (Math.abs(recSig.f0 - refSig.f0) / Math.max(20, refSig.f0)) * 100;
    const envR = bestLagEnvR(refSig.env, recSig.env);

    console.log(
      `[${b.id.padEnd(14)}] peak=${refSig.peak.toFixed(2)} cent=${refSig.centroid.toFixed(0).padStart(4)}Hz ` +
        `tract(${b.body.tractScale.toFixed(2)}→${ext.body.tractScale.toFixed(2)}) ` +
        `pitch(${b.body.pitchScale.toFixed(2)}→${ext.body.pitchScale.toFixed(2)}) ` +
        `F0=${refSig.f0.toFixed(0)}→${recSig.f0.toFixed(0)}Hz[${f0Err.toFixed(1)}%] ` +
        `envR=${envR.toFixed(2)} ltasMAE=${ltasMae.toFixed(2)}dB match=${ext.diagnostics.matchedBreedId}`,
    );
  }

  const trueTracts = breeds.map((b) => b.body.tractScale);
  const predTracts = refSigs.map((s) => s.ext.body.tractScale);
  const truePitches = breeds.map((b) => b.body.pitchScale);
  const predPitches = refSigs.map((s) => s.ext.body.pitchScale);
  const trueCents = refSigs.map((s) => s.centroid);

  // Same-call & Held-out Cross-call Breed ID Top-1 / Top-2 accuracy
  let sameTop1 = 0;
  let sameTop2 = 0;
  let heldTop1 = 0;
  let heldTop2 = 0;
  let breedMatchTop1 = 0;
  for (let i = 0; i < breeds.length; i++) {
    if (refSigs[i].ext.diagnostics.matchedBreedId === breeds[i].id) breedMatchTop1++;
    const sameRanks = refSigs
      .map((r, j) => ({ j, d: sigDist(recSigs[i], r) }))
      .sort((a, b) => a.d - b.d);
    if (sameRanks[0].j === i) sameTop1++;
    if (sameRanks[0].j === i || sameRanks[1].j === i) sameTop2++;

    const heldRanks = heldRefSigs
      .map((r, j) => ({ j, d: sigDist(heldClonedSigs[i], r) }))
      .sort((a, b) => a.d - b.d);
    if (heldRanks[0].j === i) heldTop1++;
    if (heldRanks[0].j === i || heldRanks[1].j === i) heldTop2++;
  }

  const rTract = pearson(trueTracts, predTracts);
  const rPitch = pearson(truePitches, predPitches);
  const rSizeCent = pearson(trueTracts, trueCents); // should be strongly negative (smaller tract -> higher centroid!)
  console.log(
    `  SUMMARY ${sp}: phys(size↔centroid r=${rSizeCent.toFixed(2)}, centSpan=${Math.min(...trueCents).toFixed(0)}..${Math.max(...trueCents).toFixed(0)}Hz) | ` +
      `clone(tract r=${rTract.toFixed(2)}, pitch r=${rPitch.toFixed(2)}, autoBreed=${breedMatchTop1}/${breeds.length}) | ` +
      `ID same-call(Top1=${sameTop1}/${breeds.length}, Top2=${sameTop2}/${breeds.length}) held-out(${heldOutCall}: Top1=${heldTop1}/${breeds.length}, Top2=${heldTop2}/${breeds.length})`,
  );
}

async function main() {
  // Dogs: test bark (universal dog vocalization) + held-out howl transfer!
  await evalSpecies("wolf", "bark", 1.0, "howl", 2.9);
  // Cats: test meow (universal cat vocalization) + held-out chirp transfer!
  await evalSpecies("cat", "meow", 1.2, "chirp", 0.9);
}

void main();
