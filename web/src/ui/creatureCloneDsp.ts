/**
 * Pure-browser DSP analyzer for simple animal voice & call cloning (`wolf`/Dog, `cat`, `songbird`).
 *
 * Extracts BOTH:
 *   1. Static individual timbre/anatomy (`CreatureBodyProfile`: tract scale, pitch register,
 *      brightness shelf, roughness bias, bounded 6-band LTAS residual EQ) for keyboard play and
 *      built-in calls.
 *   2. Editable keyframed call trajectory (`CallKey[]` + `pitchRef` + compact envelope preview)
 *      via multi-channel Douglas-Peucker simplification so users can replay, transpose, and edit
 *      cloned calls on a visual timeline.
 *
 * Zero external dependencies, zero raw audio retained, runs in <50 ms on CPU.
 */

import type { CallKey, CreatureBodyProfile } from "../wasm/types.ts";
import { matchClosestBreed } from "./creatureBreeds.ts";

export type CloneSpeciesId = "wolf" | "cat" | "songbird";

export const CLONE_SPECIES_IDS: readonly CloneSpeciesId[] = ["wolf", "cat", "songbird"] as const;

export function isCloneSpecies(id: string): id is CloneSpeciesId {
  return id === "wolf" || id === "cat" || id === "songbird";
}

export const CREATURE_EQ_BANDS_HZ = [120, 350, 900, 2200, 4800, 8500] as const;

export interface ExtractedAnimalClone {
  speciesId: CloneSpeciesId;
  body: CreatureBodyProfile;
  call: {
    pitchRef: number;
    duration: number;
    keys: CallKey[];
    wavePeaks: number[];
  };
  diagnostics: {
    voicedRatio: number;
    medianF0Hz: number;
    centroidHz: number;
    trimmedDurationSec: number;
    detectedRegime: string;
    matchedBreedId: string;
    matchedBreedConfidence: number;
  };
}

interface SpeciesRef {
  f0Min: number;
  f0Max: number;
  nominalPitch: number;
  nominalCentroid: number;
  nominalRough: number;
  /** Nominal relative 6-band LTAS profile (dB, zero-mean) at CREATURE_EQ_BANDS_HZ */
  nominalLtas: [number, number, number, number, number, number];
  /** Primary & secondary editable parameter keys for the visual curve editor */
  primaryParam: string;
  secondaryParam: string;
  /** Default pressure range [min, max] */
  pressureLo: number;
  pressureHi: number;
}

const SPECIES_REFS: Record<CloneSpeciesId, SpeciesRef> = {
  // Calibrated directly against 48 kHz WASM + CHBC0002-v7 Hybrid-Phase Bio-Cavity canonical renders
  // (eliminating phantom bass cuts / treble boosts on cloned real dogs, cats, and songbirds).
  wolf: {
    f0Min: 50,
    f0Max: 1800,
    nominalPitch: 467,
    nominalCentroid: 1120,
    nominalRough: 0.30,
    nominalLtas: [-5.50, 27.00, 20.35, 1.00, -17.00, -25.85],
    primaryParam: "mouth",
    secondaryParam: "rough",
    pressureLo: 7.5,
    pressureHi: 22.0,
  },
  cat: {
    f0Min: 170,
    f0Max: 1850,
    nominalPitch: 648,
    nominalCentroid: 1858,
    nominalRough: 0.28,
    nominalLtas: [-20.80, 11.70, 16.27, 12.91, -5.64, -14.44],
    primaryParam: "mouth",
    secondaryParam: "vowel",
    pressureLo: 5.5,
    pressureHi: 12.8,
  },
  songbird: {
    f0Min: 900,
    f0Max: 8800,
    nominalPitch: 3006,
    nominalCentroid: 3780,
    nominalRough: 0.32,
    nominalLtas: [-30.99, -27.10, 0.35, 35.87, 19.50, 2.36],
    primaryParam: "gape",
    secondaryParam: "drive",
    pressureLo: 0.45,
    pressureHi: 1.35,
  },
};

// Canine bark regime has substantially warmer sub-600 Hz chest body than long melodic howls.
const WOLF_BARK_NOMINAL_LTAS: [number, number, number, number, number, number] = [
  12.05, 19.71, 15.25, 0.81, -17.53, -30.29,
];

export function speciesTimelineMeta(speciesId: CloneSpeciesId): {
  f0Min: number;
  f0Max: number;
  primaryParam: string;
  secondaryParam: string;
} {
  const r = SPECIES_REFS[speciesId];
  return {
    f0Min: r.f0Min,
    f0Max: r.f0Max,
    primaryParam: r.primaryParam,
    secondaryParam: r.secondaryParam,
  };
}

export function defaultCreatureBody(): CreatureBodyProfile {
  return {
    tractScale: 1.0,
    muzzleRatio: 1.0,
    pitchScale: 1.0,
    brightnessDb: 0.0,
    roughnessBias: 0.0,
    nasalBias: 0.0,
    softness: 0.0,
    eqGainsDb: [0, 0, 0, 0, 0, 0],
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function roundN(v: number, digits = 3): number {
  const p = Math.pow(10, digits);
  return Math.round(v * p) / p;
}

/** Linear-interpolated resampling to 24 kHz mono (covers 15 Hz .. 11.8 kHz biological band). */
export function resampleTo24k(samples: Float32Array, srcRate: number): Float32Array {
  const targetRate = 24000;
  if (samples.length === 0) return new Float32Array(0);
  if (Math.abs(srcRate - targetRate) < 1) {
    return samples.slice();
  }
  const ratio = srcRate / targetRate;
  const outLen = Math.max(1, Math.floor(samples.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = samples[idx] ?? 0;
    const b = samples[Math.min(samples.length - 1, idx + 1)] ?? a;
    out[i] = a + (b - a) * frac;
  }
  return out;
}

/** In-place iterative radix-2 Cooley-Tukey FFT. */
function fftRadix2(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (-2 * Math.PI) / len;
    const wRe = Math.cos(ang);
    const wIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let curRe = 1;
      let curIm = 0;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + half] * curRe - im[i + j + half] * curIm;
        const vIm = re[i + j + half] * curIm + im[i + j + half] * curRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nextRe;
      }
    }
  }
}

/**
 * YIN + Harmonic-Sum hybrid pitch detector for mammals (`wolf`/Dog 60..1800 Hz, `cat` 170..1850 Hz).
 * Cross-checks candidate YIN minima (including octave/subharmonic multiples) against the frame's
 * harmonic spectrum so rough dog barks do not drop to f0/3 ventricular rattle and cat meows do not
 * lock onto the 2nd harmonic formant.
 */
function detectPitchYin(
  buf: Float32Array,
  offset: number,
  winSize: number,
  fs: number,
  fMin: number,
  fMax: number,
  mag?: Float32Array,
  nFft = 1024,
): { hz: number; voicing: number } {
  const maxLag = Math.min(winSize >> 1, Math.floor(fs / fMin));
  const minLag = Math.max(2, Math.floor(fs / fMax));
  if (maxLag <= minLag + 2 || offset + winSize > buf.length) {
    return { hz: 0, voicing: 0 };
  }
  const cmnd = new Float32Array(maxLag + 1);
  const half = winSize >> 1;
  let running = 0;
  cmnd[0] = 1;
  for (let tau = 1; tau <= maxLag; tau++) {
    let s = 0;
    for (let i = 0; i < half; i++) {
      const d = buf[offset + i] - buf[offset + i + tau];
      s += d * d;
    }
    running += s;
    cmnd[tau] = running > 1e-12 ? (s * tau) / running : 1;
  }

  // Collect local minima of CMND inside [minLag, maxLag] (up to 0.58 so rough barks still register true low F0!)
  const cands: Array<{ tau: number; val: number }> = [];
  let globTau = minLag;
  let globVal = 1.0;
  for (let tau = minLag; tau <= maxLag; tau++) {
    const v = cmnd[tau];
    if (v < globVal) {
      globVal = v;
      globTau = tau;
    }
    if (tau > minLag && tau < maxLag && v <= cmnd[tau - 1] && v < cmnd[tau + 1] && v < 0.58) {
      cands.push({ tau, val: v });
    }
  }
  if (cands.length === 0) cands.push({ tau: globTau, val: globVal });

  // Score candidates combining YIN periodicity (1 - cmnd) with spectral fundamental+harmonic support
  // (plus missing-fundamental comb support at f/2 so rough canine barks never lock onto F1 ~420 Hz!).
  const binHz = fs / nFft;
  const maxBin = mag ? mag.length - 1 : 0;
  const specAt = (hz: number): number => {
    if (!mag || hz <= 0) return 0;
    const b = Math.round(hz / binHz);
    if (b < 1 || b > maxBin) return 0;
    return Math.max(mag[Math.max(1, b - 1)], mag[b], mag[Math.min(maxBin, b + 1)]);
  };

  let bestTau = globTau;
  let bestVal = globVal;
  let bestScore = -1e9;

  // Normalize spectral peak in [fMin, min(fMax*2, 4500)]
  let specPeak = 1e-8;
  if (mag) {
    const b0 = Math.max(1, Math.floor(fMin / binHz));
    const b1 = Math.min(maxBin, Math.ceil(Math.min(fMax * 2, 4500) / binHz));
    for (let b = b0; b <= b1; b++) if (mag[b] > specPeak) specPeak = mag[b];
  }

  for (const c of cands) {
    const hz = fs / c.tau;
    const yinScore = 1.0 - c.val;
    let harmScore = 0;
    if (mag) {
      const e1 = specAt(hz) / specPeak;
      const e2 = specAt(hz * 2) / specPeak;
      const e3 = specAt(hz * 3) / specPeak;
      const e4 = specAt(hz * 4) / specPeak;
      // Check half-frequency f0/2 fundamental AND odd harmonics (1.5*hz, 2.5*hz) which ONLY exist if true F0 is hz/2!
      const eHalf = hz * 0.5 >= fMin ? specAt(hz * 0.5) / specPeak : 0;
      const eOdd1 = hz * 0.5 >= fMin ? specAt(hz * 1.5) / specPeak : 0;
      const eOdd2 = hz * 0.5 >= fMin ? specAt(hz * 2.5) / specPeak : 0;
      const oddSupport = 0.5 * (eOdd1 + eOdd2);
      const tau2 = c.tau * 2;
      const yinAt2 = tau2 <= maxLag ? cmnd[tau2] : 1.0;
      const octavePenalty =
        (eHalf > 0.14 && (eHalf > e1 * 0.22 || yinAt2 < c.val + 0.15)) ||
        (oddSupport > 0.24 && yinAt2 < c.val + 0.18)
          ? 0.62 * Math.max(eHalf, oddSupport, 0.45)
          : 0;
      harmScore = 0.48 * e1 + 0.28 * e2 + 0.15 * e3 + 0.09 * e4 - octavePenalty;
    }
    const score = yinScore * 1.15 + harmScore * 0.85;
    if (score > bestScore) {
      bestScore = score;
      bestTau = c.tau;
      bestVal = c.val;
    }
  }

  if (bestTau <= minLag || bestTau >= maxLag) {
    const hz = bestTau > 0 ? fs / bestTau : 0;
    return { hz, voicing: clamp(1 - bestVal, 0, 1) };
  }
  const y0 = cmnd[bestTau - 1];
  const y1 = cmnd[bestTau];
  const y2 = cmnd[bestTau + 1];
  const denom = y0 - 2 * y1 + y2;
  const shift = Math.abs(denom) > 1e-9 ? clamp((0.5 * (y0 - y2)) / denom, -0.5, 0.5) : 0;
  const tauRefined = bestTau + shift;
  return {
    hz: fs / Math.max(1, tauRefined),
    voicing: clamp(1 - bestVal, 0, 1),
  };
}

/** Spectral-peak pitch tracker for high-frequency songbird syrinx calls (900..8800 Hz). */
function detectPitchSpectral(
  mag: Float32Array,
  fs: number,
  nFft: number,
  fMin: number,
  fMax: number,
): { hz: number; voicing: number; biphonic: number } {
  const binHz = fs / nFft;
  const bLo = Math.max(1, Math.floor(fMin / binHz));
  const bHi = Math.min((nFft >> 1) - 2, Math.ceil(fMax / binHz));
  let peakBin = bLo;
  let peakMag = 0;
  const bandMags: number[] = [];
  for (let b = bLo; b <= bHi; b++) {
    const m = mag[b];
    bandMags.push(m);
    if (m > peakMag) {
      peakMag = m;
      peakBin = b;
    }
  }
  if (peakMag <= 1e-8 || bandMags.length === 0) return { hz: 0, voicing: 0, biphonic: 0 };

  // Check if half-frequency subharmonic is strong (avoid tracking 2nd harmonic on buzzy bird calls)
  const halfBin = Math.round(peakBin / 2);
  if (halfBin >= bLo && mag[halfBin] > peakMag * 0.42) {
    peakBin = halfBin;
    peakMag = mag[halfBin];
  }

  // Parabolic interpolation in log-magnitude domain
  const m0 = Math.log(mag[Math.max(1, peakBin - 1)] + 1e-9);
  const m1 = Math.log(peakMag + 1e-9);
  const m2 = Math.log(mag[Math.min((nFft >> 1) - 1, peakBin + 1)] + 1e-9);
  const denom = m0 - 2 * m1 + m2;
  const shift = Math.abs(denom) > 1e-9 ? clamp((0.5 * (m0 - m2)) / denom, -0.5, 0.5) : 0;
  const hz = (peakBin + shift) * binHz;

  // Sweep-invariant tonal SNR: peak magnitude vs median background magnitude in the syrinx band
  bandMags.sort((a, b) => a - b);
  const medMag = bandMags[bandMags.length >> 1] + 1e-9;
  const snrDb = 20 * Math.log10(peakMag / medMag);
  const voicing = clamp((snrDb - 8) / 22, 0, 1);

  // Detect secondary independent peak (for two-voice songbird biphony)
  let secondMag = 0;
  for (let b = bLo; b <= bHi; b++) {
    if (Math.abs(b - peakBin) < 3 || Math.abs(b - peakBin * 2) < 3) continue;
    if (mag[b] > secondMag) secondMag = mag[b];
  }
  const biphonic = clamp(secondMag / Math.max(1e-9, peakMag), 0, 1);
  return { hz, voicing, biphonic };
}

function median3(arr: Float32Array): Float32Array {
  const n = arr.length;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = arr[Math.max(0, i - 1)];
    const b = arr[i];
    const c = arr[Math.min(n - 1, i + 1)];
    out[i] = a + b + c - Math.min(a, b, c) - Math.max(a, b, c);
  }
  return out;
}

function weightedMedian(values: number[], weights: number[], fallback: number): number {
  if (values.length === 0) return fallback;
  const pairs = values
    .map((v, i) => ({ v, w: Math.max(0, weights[i] ?? 0) }))
    .filter((p) => Number.isFinite(p.v) && p.w > 0)
    .sort((a, b) => a.v - b.v);
  if (pairs.length === 0) return fallback;
  const total = pairs.reduce((s, p) => s + p.w, 0);
  let acc = 0;
  for (const p of pairs) {
    acc += p.w;
    if (acc >= total * 0.5) return p.v;
  }
  return pairs[pairs.length - 1].v;
}

/** Detect 18..36 Hz purr amplitude modulation in frame RMS envelope (100 Hz frame rate). */
function detectPurrModulation(rms: Float32Array, frameHz: number): { strength: number; rateHz: number } {
  if (rms.length < 24) return { strength: 0, rateHz: 26 };
  let mean = 0;
  for (let i = 0; i < rms.length; i++) mean += rms[i];
  mean /= rms.length;
  let denom = 0;
  for (let i = 0; i < rms.length; i++) {
    const d = rms[i] - mean;
    denom += d * d;
  }
  if (denom < 1e-10) return { strength: 0, rateHz: 26 };
  const minLag = Math.max(2, Math.floor(frameHz / 36));
  const maxLag = Math.min(rms.length >> 1, Math.ceil(frameHz / 18));
  let bestCorr = 0;
  let bestLag = 4;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let s = 0;
    for (let i = 0; i < rms.length - lag; i++) {
      s += (rms[i] - mean) * (rms[i + lag] - mean);
    }
    const c = s / denom;
    if (c > bestCorr) {
      bestCorr = c;
      bestLag = lag;
    }
  }
  return { strength: clamp(bestCorr, 0, 1), rateHz: clamp(frameHz / bestLag, 18, 36) };
}

interface DenseFrame {
  t: number;
  gate: number;
  pitch: number;
  primary: number;
  secondary: number;
  extra: Record<string, number>;
}

/** Multi-channel Douglas-Peucker simplification keeping sharpest pitch/gate/articulation points. */
function simplifyFrames(frames: DenseFrame[], logF0Min: number, logF0Span: number, maxKeys = 44): DenseFrame[] {
  const n = frames.length;
  if (n <= 2) return frames.slice();

  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;

  // Always preserve sharp gate onset/offset transitions, silence valley bottoms, and local burst peaks
  // so multi-bark & multi-chirp gaps stay razor-sharp without residual voicing.
  for (let i = 1; i < n - 1; i++) {
    const prev = frames[i - 1].gate;
    const cur = frames[i].gate;
    const next = frames[i + 1].gate;
    const isOnset = prev < 0.05 && cur >= 0.14;
    const isOffset = cur >= 0.14 && next < 0.05;
    const isSilentEdge = (cur < 0.03 && (prev >= 0.12 || next >= 0.12));
    const isLocalPeak = cur > 0.32 && cur >= prev && cur > next && cur - Math.min(prev, next) > 0.06;
    if (isOnset || isOffset || isSilentEdge || isLocalPeak) {
      keep[i] = 1;
    }
  }

  const dist = (i: number, a: number, b: number): number => {
    const fa = frames[a];
    const fb = frames[b];
    const fi = frames[i];
    const span = Math.max(1e-6, fb.t - fa.t);
    const u = (fi.t - fa.t) / span;
    const dGate = Math.abs(fi.gate - (fa.gate + (fb.gate - fa.gate) * u)) * 1.65;
    const la = Math.log(Math.max(20, fa.pitch));
    const lb = Math.log(Math.max(20, fb.pitch));
    const li = Math.log(Math.max(20, fi.pitch));
    const dPitch = (Math.abs(li - (la + (lb - la) * u)) / Math.max(0.25, logF0Span)) * (0.35 + 1.55 * fi.gate);
    const dPrim = Math.abs(fi.primary - (fa.primary + (fb.primary - fa.primary) * u)) * 0.85;
    const dSec = Math.abs(fi.secondary - (fa.secondary + (fb.secondary - fa.secondary) * u)) * 0.75;
    return Math.max(dGate, dPitch, dPrim, dSec);
  };

  let keptCount = 0;
  for (let i = 0; i < n; i++) keptCount += keep[i];

  // Iteratively insert the point with maximum deviation across all intervals up to maxKeys
  while (keptCount < maxKeys) {
    let bestIdx = -1;
    let bestErr = 0.032; // tight 3.2% fit for crisp bark bursts & chirp sweeps
    let a = 0;
    for (let b = 1; b < n; b++) {
      if (!keep[b]) continue;
      for (let i = a + 1; i < b; i++) {
        const e = dist(i, a, b);
        if (e > bestErr) {
          bestErr = e;
          bestIdx = i;
        }
      }
      a = b;
    }
    if (bestIdx < 0) break;
    keep[bestIdx] = 1;
    keptCount++;
  }

  const out: DenseFrame[] = [];
  for (let i = 0; i < n; i++) {
    if (keep[i]) out.push(frames[i]);
  }
  if (out.length > maxKeys + 10) {
    const step = (out.length - 1) / (maxKeys - 1);
    const trimmed: DenseFrame[] = [];
    for (let k = 0; k < maxKeys; k++) {
      trimmed.push(out[Math.round(k * step)]);
    }
    return trimmed;
  }
  void logF0Min;
  return out;
}

/**
 * Analyze a real animal recording (`samples` @ `sampleRate`) for the chosen species (`wolf`, `cat`,
 * or `songbird`), returning BOTH a static `CreatureBodyProfile` and an editable `CallKey[]` plan.
 */
export function extractAnimalClone(
  rawSamples: Float32Array,
  sampleRate: number,
  speciesId: CloneSpeciesId,
): ExtractedAnimalClone {
  const ref = SPECIES_REFS[speciesId];
  const fs = 24000;
  const xFull = resampleTo24k(rawSamples, sampleRate);

  // DC remove + peak normalize
  let mean = 0;
  for (let i = 0; i < xFull.length; i++) mean += xFull[i];
  mean /= Math.max(1, xFull.length);
  let peak = 0;
  for (let i = 0; i < xFull.length; i++) {
    const v = xFull[i] - mean;
    xFull[i] = v;
    const a = Math.abs(v);
    if (a > peak) peak = a;
  }
  if (peak > 1e-6) {
    const inv = 0.92 / peak;
    for (let i = 0; i < xFull.length; i++) xFull[i] *= inv;
  }

  // 5 ms hop for crisp dog bark attacks; 10 ms for cat meows & fluid songbird chirps (avoids rapid labia re-ignition clicks)
  const hop = speciesId === "wolf" ? 120 : 240;
  // Songbird rapid FM chirps (45 ms) need a sharper 512-pt (21 ms) window; mammals use 1024-pt (43 ms)
  const nFft = speciesId === "songbird" ? 512 : 1024;
  const nRawFrames = Math.max(1, Math.floor((xFull.length - hop) / hop));
  const rawRms = new Float32Array(nRawFrames);
  let maxRms = 1e-6;
  for (let f = 0; f < nRawFrames; f++) {
    const s0 = f * hop;
    let e = 0;
    for (let k = 0; k < hop && s0 + k < xFull.length; k++) {
      const v = xFull[s0 + k];
      e += v * v;
    }
    const r = Math.sqrt(e / hop);
    rawRms[f] = r;
    if (r > maxRms) maxRms = r;
  }

  const vadThresh = maxRms * 0.045;
  let firstActive = 0;
  let lastActive = nRawFrames - 1;
  while (firstActive < nRawFrames - 1 && rawRms[firstActive] < vadThresh) firstActive++;
  while (lastActive > firstActive && rawRms[lastActive] < vadThresh) lastActive--;
  const padFrames = 4; // 40 ms lead/tail
  // Preserve natural short lead-in (<= 0.35 s) so cloned clips stay time-aligned with real recordings;
  // only trim long leading silence > 0.35 s.
  const leadSec = (firstActive * hop) / fs;
  const trimStart = leadSec <= 0.35 ? 0 : Math.max(0, (firstActive - padFrames) * hop);
  const maxSamples = Math.floor(4.0 * fs);
  const trimEnd = Math.min(xFull.length, Math.max(trimStart + nFft, Math.min((lastActive + padFrames + 1) * hop, trimStart + maxSamples)));
  const x = xFull.subarray(trimStart, trimEnd);
  const duration = Math.max(0.12, x.length / fs);

  // Build Hann window + frame analysis
  const hann = new Float32Array(nFft);
  for (let i = 0; i < nFft; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (nFft - 1)));
  const nFrames = Math.max(3, Math.floor(Math.max(1, x.length - nFft) / hop) + 1);
  const re = new Float32Array(nFft);
  const im = new Float32Array(nFft);
  const mag = new Float32Array((nFft >> 1) + 1);

  const fRms = new Float32Array(nFrames);
  const fPitch = new Float32Array(nFrames);
  const fVoicing = new Float32Array(nFrames);
  const fCentroid = new Float32Array(nFrames);
  const fFlatness = new Float32Array(nFrames);
  const fHiRatio = new Float32Array(nFrames);
  const fBiphonic = new Float32Array(nFrames);
  const fFlux = new Float32Array(nFrames);
  const fVowelRatio = new Float32Array(nFrames);
  const prevMag = new Float32Array((nFft >> 1) + 1);

  const ltasPower = new Float64Array(6);
  let ltasWeightSum = 0;
  const binHz = fs / nFft;
  const bandEdges = [
    [60, 220],
    [220, 580],
    [580, 1450],
    [1450, 3300],
    [3300, 6400],
    [6400, 11200],
  ];

  let frameMaxRms = 1e-6;
  for (let fi = 0; fi < nFrames; fi++) {
    const s0 = fi * hop;
    let e = 0;
    for (let k = 0; k < nFft; k++) {
      const sample = s0 + k < x.length ? x[s0 + k] : 0;
      e += sample * sample;
      re[k] = sample * hann[k];
      im[k] = 0;
    }
    const rms = Math.sqrt(e / nFft);
    fRms[fi] = rms;
    if (rms > frameMaxRms) frameMaxRms = rms;

    fftRadix2(re, im);
    let sumMag = 0;
    let sumFreqMag = 0;
    let sumLog = 0;
    let hiMag = 0;
    let f1Band = 0;
    let f2Band = 0;
    let fluxAcc = 0;
    const half = nFft >> 1;
    for (let b = 1; b <= half; b++) {
      const m = Math.hypot(re[b], im[b]);
      const dm = m - prevMag[b];
      if (dm > 0) fluxAcc += dm;
      prevMag[b] = m;
      mag[b] = m;
      sumMag += m;
      const hz = b * binHz;
      sumFreqMag += hz * m;
      sumLog += Math.log(m + 1e-9);
      if (hz >= 2500) hiMag += m;
      if (hz >= 450 && hz <= 1450) f1Band += m * m;
      else if (hz >= 1550 && hz <= 3800) f2Band += m * m;
    }
    fFlux[fi] = sumMag > 1e-8 ? clamp(fluxAcc / sumMag, 0, 1.5) : 0;
    // Log F2/F1 formant ratio (dB) drives true feline "ee <-> aa <-> oo" mouth/vowel glide
    fVowelRatio[fi] = 10 * Math.log10((f2Band + 1e-9) / (f1Band + 1e-9));
    fCentroid[fi] = sumMag > 1e-8 ? sumFreqMag / sumMag : ref.nominalCentroid;
    const geomMean = Math.exp(sumLog / half);
    const arithMean = sumMag / half;
    fFlatness[fi] = arithMean > 1e-9 ? clamp(geomMean / arithMean, 0, 1) : 0;
    fHiRatio[fi] = sumMag > 1e-8 ? clamp(hiMag / sumMag, 0, 1) : 0;

    if (speciesId === "songbird") {
      const sp = detectPitchSpectral(mag, fs, nFft, ref.f0Min, ref.f0Max);
      fPitch[fi] = sp.hz;
      fVoicing[fi] = sp.voicing;
      fBiphonic[fi] = sp.biphonic;
    } else {
      const yp = detectPitchYin(x, s0, Math.min(nFft, x.length - s0), fs, ref.f0Min, ref.f0Max, mag, nFft);
      fPitch[fi] = yp.hz;
      fVoicing[fi] = yp.voicing;
    }

    // Accumulate energy-weighted 6-band LTAS
    const w = rms * rms;
    if (w > 1e-8) {
      ltasWeightSum += w;
      for (let bi = 0; bi < 6; bi++) {
        const bLo = Math.max(1, Math.floor(bandEdges[bi][0] / binHz));
        const bHi = Math.min(half, Math.ceil(bandEdges[bi][1] / binHz));
        let bp = 0;
        for (let b = bLo; b <= bHi; b++) bp += mag[b] * mag[b];
        ltasPower[bi] += w * (bp / Math.max(1, bHi - bLo + 1));
      }
    }
  }

  // Smooth pitch contour (3-frame median) + harmonic de-glitching around medianF0
  const pitchMed = median3(fPitch);
  const fGate = new Float32Array(nFrames);
  const activeF0s: number[] = [];
  const activeWeights: number[] = [];
  const activeCentroids: number[] = [];
  let voicedFrames = 0;
  let activeFrames = 0;
  let roughnessSum = 0;
  let hiHissFrames = 0;

  for (let fi = 0; fi < nFrames; fi++) {
    // Crisp noise-gate floor so inter-bark / inter-chirp gaps drop cleanly to gate=0
    const gRaw = clamp((fRms[fi] / frameMaxRms - 0.075) / 0.90, 0, 1);
    fGate[fi] = gRaw < 0.02 ? 0 : Math.pow(gRaw, 0.78);
    if (fGate[fi] > 0.14) {
      activeFrames++;
      activeCentroids.push(fCentroid[fi]);
      const aper = clamp(1 - fVoicing[fi] + 0.5 * fFlatness[fi], 0, 1);
      roughnessSum += aper;
      if (fVoicing[fi] > 0.30 && pitchMed[fi] >= ref.f0Min && pitchMed[fi] <= ref.f0Max) {
        voicedFrames++;
        activeF0s.push(pitchMed[fi]);
        activeWeights.push(fGate[fi] * fVoicing[fi]);
      }
      if (fHiRatio[fi] > 0.42 && fVoicing[fi] < 0.35) hiHissFrames++;
    }
  }

  const medianF0 = clamp(weightedMedian(activeF0s, activeWeights, ref.nominalPitch), ref.f0Min, ref.f0Max);
  const medianCentroid = weightedMedian(
    activeCentroids,
    activeCentroids.map(() => 1),
    ref.nominalCentroid,
  );
  const voicedRatio = activeFrames > 0 ? voicedFrames / activeFrames : 0;
  const meanRough = activeFrames > 0 ? roughnessSum / activeFrames : ref.nominalRough;
  const purrDet = speciesId === "cat" ? detectPurrModulation(fRms, fs / hop) : { strength: 0, rateHz: 26 };
  const isCatHiss = speciesId === "cat" && activeFrames > 0 && hiHissFrames / activeFrames > 0.55 && voicedRatio < 0.35;
  const isCatPurr = speciesId === "cat" && purrDet.strength > 0.38 && medianCentroid < 1050 && voicedRatio < 0.45;

  // Fold occasional 2x/3x harmonic lock-ons back toward medianF0 on mammals
  if (speciesId !== "songbird") {
    for (let fi = 0; fi < nFrames; fi++) {
      let p = pitchMed[fi];
      if (p > medianF0 * 1.75) {
        const halfP = p * 0.5;
        const thirdP = p / 3;
        if (Math.abs(Math.log2(halfP / medianF0)) < 0.48 && halfP >= ref.f0Min) p = halfP;
        else if (Math.abs(Math.log2(thirdP / medianF0)) < 0.48 && thirdP >= ref.f0Min) p = thirdP;
        pitchMed[fi] = p;
      }
    }
  }

  // Fill unvoiced/silent & low-SNR tail frames smoothly from reliable high-gate voiced anchors
  // (prevents exaggerated terminal pitch warble and watery rapid bird FM jitter!)
  const cleanPitch = new Float32Array(nFrames);
  let lastGood = medianF0;
  const pAlpha = speciesId === "songbird" ? 0.52 : 0.65;
  for (let fi = 0; fi < nFrames; fi++) {
    const reliable = fGate[fi] > 0.22 && fVoicing[fi] > 0.34 && pitchMed[fi] >= ref.f0Min && pitchMed[fi] <= ref.f0Max;
    if (reliable) {
      lastGood = Math.exp(Math.log(lastGood) * (1 - pAlpha) + Math.log(pitchMed[fi]) * pAlpha);
      cleanPitch[fi] = lastGood;
    } else {
      cleanPitch[fi] = lastGood * (fGate[fi] > 0.04 ? 0.96 : 1.0);
    }
  }
  // Backward fill leading frames before first reliable voiced frame
  let nextGood = medianF0;
  for (let fi = nFrames - 1; fi >= 0; fi--) {
    if (fGate[fi] > 0.22 && fVoicing[fi] > 0.34 && pitchMed[fi] >= ref.f0Min && pitchMed[fi] <= ref.f0Max) {
      nextGood = cleanPitch[fi];
    } else if (fi < nFrames / 3) {
      cleanPitch[fi] = nextGood;
    }
  }

  // ── 1. Estimate Static CreatureBodyProfile (with breed-level anatomy & glottal cues) ────
  // Widened to cover toy dogs (0.40) through giant breeds (1.48) and kittens through Maine Coons.
  const ltasDb = [0, 0, 0, 0, 0, 0];
  if (ltasWeightSum > 0) {
    let avgDb = 0;
    for (let bi = 0; bi < 6; bi++) {
      ltasDb[bi] = 10 * Math.log10(ltasPower[bi] / ltasWeightSum + 1e-12);
      avgDb += ltasDb[bi];
    }
    avgDb /= 6;
    for (let bi = 0; bi < 6; bi++) ltasDb[bi] -= avgDb;
  }
  // On canines, barks/growls naturally sit lower (~255 Hz) with warmer chest LTAS than long melodic howls (~465 Hz).
  const isCanineBark = speciesId === "wolf" && (duration < 1.25 || meanRough > 0.34);
  const effNominalLtas = isCanineBark ? WOLF_BARK_NOMINAL_LTAS : ref.nominalLtas;
  const effNominalCent = isCanineBark ? 1050 : ref.nominalCentroid;

  // Orthogonal decomposition: extract smooth 1.8 kHz high-shelf tilt first, then bounded 6-band residual EQ.
  // Ignore sub-F0 ambient room rumble bands (songbird: bands 0-1 <580 Hz; cat: band 0 <220 Hz, and
  // band 1 <580 Hz smoothly faded out for high-F0 soprano cats >680 Hz whose fundamental sits above 580 Hz)
  // so empty sub-F0 noise floor never pegs brightnessDb/softness into either a hollow flute or metallic screech!
  const catB1W = speciesId === "cat" ? clamp((820 - medianF0) / 140, 0, 1) : 1;
  const rawDiff = ltasDb.map((v, bi) => {
    if (speciesId === "songbird" && bi < 2) return 0;
    if (speciesId === "cat" && bi === 0) return 0;
    if (speciesId === "cat" && bi === 1) return (v - effNominalLtas[bi]) * catB1W;
    return v - effNominalLtas[bi];
  });
  const hiMean =
    speciesId === "cat"
      ? (rawDiff[3] + rawDiff[4]) / 2
      : (rawDiff[3] + rawDiff[4] + rawDiff[5]) / 3;
  const loMean =
    speciesId === "songbird"
      ? rawDiff[2]
      : speciesId === "cat"
        ? (rawDiff[1] * catB1W + rawDiff[2]) / (1 + catB1W)
        : (rawDiff[0] + rawDiff[1] + rawDiff[2]) / 3;
  const tiltDiff = hiMean - loMean;

  // Combine spectral centroid ratio with in-band formant LTAS balance (down-weighting sub-F0 band[0]
  // when F0 > 280 Hz so pure-FDTD vs Bio-Cavity sub-220 Hz floor never biases body size, while keeping
  // full band[0] sensitivity for deep giant breeds like Mastiffs whose F0 sits inside 60–220 Hz).
  const centRatio = effNominalCent / Math.max(200, medianCentroid);
  const subBandW = medianF0 < 280 ? 1.0 : 0.25;
  const lowEndShift =
    speciesId === "cat"
      ? (rawDiff[1] + 0.5 * rawDiff[2] - rawDiff[3] - 0.5 * rawDiff[4]) * 0.010
      : speciesId === "wolf"
        ? (rawDiff[0] * subBandW + rawDiff[1] + 0.4 * rawDiff[2] - rawDiff[3]) * 0.014
        : (rawDiff[0] * subBandW + rawDiff[1] - rawDiff[3] - rawDiff[4]) * 0.012;
  const effNominalPitch =
    speciesId === "wolf" ? (isCanineBark ? 255 : 465) : ref.nominalPitch;
  const pitchScale = roundN(clamp(medianF0 / effNominalPitch, 0.45, 2.15), 3);
  // Gently anchor tractScale with pitch-consistent allometry so a normal adult cat with warm centroid
  // (e.g. EU Shorthair 818 Hz / 1250 Hz) is not mis-scaled into a 1.32x giant Maine Coon.
  const centExp = speciesId === "wolf" ? 0.88 : 0.62;
  const centTract = Math.pow(centRatio, centExp) * Math.exp(clamp(lowEndShift, -0.26, 0.26));
  const pitchTract = Math.pow(effNominalPitch / Math.max(80, medianF0), speciesId === "wolf" ? 0.85 : 0.42);
  const rawTract =
    speciesId === "cat"
      ? 0.58 * centTract + 0.42 * pitchTract
      : speciesId === "wolf"
        ? 0.75 * centTract + 0.25 * pitchTract
        : centTract;
  const tractScale = roundN(
    speciesId === "cat" ? clamp(rawTract, 0.60, 1.32) : clamp(rawTract, 0.42, 1.44),
    3,
  );

  // Muzzle ratio (short-snout brachycephalic vs long-snout): mid-upper F2/F3 vs pharyngeal F1 contrast
  const f2VsF1 =
    speciesId === "cat"
      ? rawDiff[3] - rawDiff[1] * 0.75
      : rawDiff[2] + 0.5 * rawDiff[3] - (rawDiff[0] + rawDiff[1]) * 0.55;
  const muzzleRatio =
    speciesId === "songbird"
      ? 1.0
      : roundN(clamp(1.0 - f2VsF1 * 0.014, 0.65, 1.25), 3);

  // Nasal resonance bias (Siamese reedy 0.9–3.3 kHz prominence & Shiba/Husky nasal whine)
  const nasalProminence = (rawDiff[2] + rawDiff[3]) * 0.5 - rawDiff[1] * 0.6;
  const nasalBias =
    speciesId === "songbird"
      ? 0.0
      : roundN(clamp(nasalProminence * 0.014, -0.20, 0.48), 3);

  // Vocal-fold softness (steep HF harmonic rolloff -> velvety Ragdoll/British Shorthair; rich HF -> reedy Siamese/Shepherd;
  // on cats, compare in-band harmonics [1,2] vs [3,4] ignoring 8.5 kHz mic rolloff so real cats never collapse into a pure flute;
  // on songbirds, strong positive softness keeps tonal chirps pure, liquid, and free of metallic hiss!)
  const hfRoll =
    speciesId === "cat"
      ? (rawDiff[1] * catB1W + rawDiff[2]) / (1 + catB1W) - (rawDiff[3] + rawDiff[4]) * 0.5
      : (rawDiff[1] + rawDiff[2]) * 0.5 - (rawDiff[4] + rawDiff[5]) * 0.5;
  const softness =
    speciesId === "songbird"
      ? roundN(clamp(0.36 * voicedRatio - 0.14 * (meanRough - 0.25), -0.10, 0.40), 3)
      : speciesId === "cat"
        ? roundN(clamp(hfRoll * 0.014, -0.14, 0.22), 3)
        : roundN(clamp(hfRoll * 0.016, -0.32, 0.38), 3);

  const brightLo = speciesId === "cat" ? -3.0 : -4.5;
  const brightHi = speciesId === "cat" ? 2.4 : 4.5;
  const brightnessDb = roundN(clamp(tiltDiff * 0.28, brightLo, brightHi), 2);
  // Approximate zero-mean shelf response across the 6 bands (120, 350, 900, 2200, 4800, 8500 Hz)
  const shelfShape = [-0.45, -0.40, -0.20, 0.15, 0.42, 0.48];
  const eqGainsDb: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
  for (let bi = 0; bi < 6; bi++) {
    if (speciesId === "cat" && bi === 0) {
      eqGainsDb[bi] = 0;
      continue;
    }
    const residual = rawDiff[bi] - brightnessDb * shelfShape[bi];
    const scale = speciesId === "cat" && bi === 5 ? 0.22 : 0.46;
    const hiCap = speciesId === "cat" && bi === 4 ? 2.0 : 4.0;
    eqGainsDb[bi] = roundN(clamp(residual * scale, -4.0, hiCap), 2);
  }
  const roughnessBias = roundN(
    speciesId === "cat" ? 0 : clamp((meanRough - ref.nominalRough) * 0.40, -0.22, 0.24),
    3,
  );

  const body: CreatureBodyProfile = {
    tractScale,
    muzzleRatio,
    pitchScale,
    brightnessDb,
    roughnessBias,
    nasalBias,
    softness,
    eqGainsDb,
  };
  const matched = matchClosestBreed(speciesId, body);

  // ── 2. Build Dense Time-Varying Parameter Frames → Simplify to Editable CallKey[] ───────
  const dense: DenseFrame[] = [];
  for (let fi = 0; fi < nFrames; fi++) {
    const t = (fi * hop) / fs;
    const g = fGate[fi];
    const p = clamp(cleanPitch[fi], ref.f0Min, ref.f0Max);
    const cent = fCentroid[fi];
    const flat = fFlatness[fi];
    const voic = fVoicing[fi];
    const flux = fFlux[fi];

    if (speciesId === "wolf") {
      // Grounded in Stage 3 u*(t) physical inversion across 75 real canine barks & 48 howls:
      // full jaw opening (0.22..0.88), chest-resonant bark pressure (22..27), dynamic tongue sweep
      // (0.18..0.82), and pitch-adaptive roughness (cleaner tonal core on small high-F0 barks,
      // richer pharyngeal/nasal chest resonance on deep large dogs).
      const onsetKick = isCanineBark ? clamp((flux - 0.22) * 1.15, 0, 1) * g : 0;
      const smallDog = clamp((p - 460) / 300, 0, 1);
      const mouth = isCanineBark
        ? clamp(0.22 + 0.48 * Math.pow(g, 0.78) + 0.14 * clamp((cent - 600) / 2000, 0, 1) + 0.08 * onsetKick, 0.16, 0.88)
        : clamp(0.18 + 0.28 * g + 0.14 * clamp((cent - 600) / 2000, 0, 1), 0.14, 0.62);
      const rough = isCanineBark
        ? clamp((0.26 - 0.10 * smallDog) + (0.38 - 0.12 * smallDog) * clamp(1 - voic + 0.22 * flat, 0, 1) + 0.10 * onsetKick, 0.14, 0.68 - 0.16 * smallDog)
        : clamp(0.06 + 0.22 * clamp(1 - voic + 0.25 * flat, 0, 1), 0.04, 0.34);
      const tongue = isCanineBark
        ? clamp(0.20 + 0.44 * g + 0.20 * clamp((cent - 650) / 1850, 0, 1), 0.16, 0.84)
        : clamp(0.14 + 0.35 * clamp((cent - 650) / 1850, 0, 1), 0.10, 0.55);
      const nasal = isCanineBark
        ? clamp(0.12 - 0.06 * smallDog + 0.10 * clamp((cent - 900) / 1800, 0, 1), 0.04, 0.26)
        : clamp(0.10 + 0.20 * (1 - rough) * clamp((p - 460) / 550, 0, 1), 0.06, 0.32);
      const pHi = isCanineBark ? 26.8 - 2.2 * smallDog : 15.8;
      const pressure = clamp(ref.pressureLo + (pHi - ref.pressureLo) * Math.pow(g, 0.72) + 1.6 * onsetKick, ref.pressureLo, 27.5);
      dense.push({
        t,
        gate: g,
        pitch: p,
        primary: mouth,
        secondary: rough,
        extra: { mouth, rough, tongue, nasal, pressure },
      });
    } else if (speciesId === "cat") {
      const hissFrame = isCatHiss || (fHiRatio[fi] > 0.46 && voic < 0.30 && g > 0.15) ? clamp(0.65 + 0.35 * fHiRatio[fi], 0, 1) : 0;
      const purrFrame = isCatPurr ? 0.95 : purrDet.strength > 0.45 && cent < 1350 && g > 0.15 ? 0.48 : 0;
      // Grounded in Stage 3 u*(t) feline meow inversion: wider expressive mouth opening (up to 0.72
      // on bright sustained meows) and steady tail pressure support without harsh high-F0 squeal.
      const vowel = clamp(0.66 - fVowelRatio[fi] * 0.028, 0.20, 0.90);
      const gHold = Math.pow(g, 0.82);
      const mouth = hissFrame > 0.4 ? 0.78 : purrFrame > 0.7 ? 0.04 : clamp(0.12 + 0.42 * gHold + 0.14 * (1 - vowel), 0.10, 0.72);
      const nasal = hissFrame > 0.4 ? 0.02 : purrFrame > 0.7 ? 0.85 : clamp(0.24 + 0.48 * (1 - mouth), 0.16, 0.86);
      const pressure = clamp(ref.pressureLo + (13.6 - ref.pressureLo) * gHold, ref.pressureLo, 13.8);
      dense.push({
        t,
        gate: g,
        pitch: p,
        primary: mouth,
        secondary: vowel,
        extra: {
          mouth,
          vowel,
          nasal,
          hiss: hissFrame,
          purr: purrFrame,
          purrRate: purrFrame > 0.05 ? purrDet.rateHz : 26.0,
          pressure,
        },
      });
    } else {
      // songbird: pure liquid whistling chirps (low drive, high OEC purity, smooth open beak gape,
      // keeping 34 simplified keys so rapid chirps never fragment into dry clicking!)
      const drive = clamp(0.08 + 0.22 * clamp((1 - voic) * 0.60 + 0.50 * flat, 0, 1), 0.06, 0.36);
      const purity = clamp(0.96 - drive * 0.34, 0.68, 0.96);
      const gape = clamp(0.32 + 0.28 * g + 0.16 * clamp((p - 1400) / 4600, 0, 1), 0.22, 0.78);
      const voices = fBiphonic[fi] > 0.44 ? 0.5 : 0.22;
      const pressure = ref.pressureLo + (ref.pressureHi - ref.pressureLo) * g;
      dense.push({
        t,
        gate: g,
        pitch: p,
        primary: gape,
        secondary: drive,
        extra: {
          gape,
          drive,
          purity,
          voices,
          tension: clamp(0.28 + 0.18 * purity, 0.22, 0.50),
          pressure,
        },
      });
    }
  }

  const simplified = simplifyFrames(
    dense,
    Math.log(ref.f0Min),
    Math.log(ref.f0Max / ref.f0Min),
    speciesId === "songbird" ? 34 : 44,
  );

  const keys: CallKey[] = simplified.map((f, idx) => {
    const gVal = roundN(idx === 0 || idx === simplified.length - 1 ? 0 : f.gate, 3);
    const v: Record<string, number> = {
      gate: gVal,
      pitch: roundN(f.pitch, 1),
    };
    for (const [k, val] of Object.entries(f.extra)) {
      v[k] = roundN(val, 3);
    }
    // Use linear ramp across silence boundaries so swells/decays stay faithful instead of lagging concavely
    const prevGate = idx > 0 ? (idx - 1 === 0 ? 0 : simplified[idx - 1].gate) : 0;
    const curve = idx === 0 ? undefined : prevGate < 0.08 || gVal < 0.08 ? ("lin" as const) : ("exp" as const);
    return {
      t: roundN(f.t, 3),
      v,
      ...(curve ? { curve } : {}),
    };
  });

  // Ensure clean start at t=0 and clean gate=0 release tail
  if (keys.length > 0) {
    keys[0].t = 0;
    keys[0].v.gate = 0;
    const last = keys[keys.length - 1];
    if (last.v.gate > 0.02) {
      keys.push({
        t: roundN(last.t + 0.05, 3),
        v: { ...last.v, gate: 0 },
        curve: "exp",
      });
    }
  }

  // Compact 96-bar waveform amplitude preview for the visual timeline backdrop (zero raw audio!)
  const peakBars = 96;
  const wavePeaks: number[] = new Array(peakBars);
  for (let i = 0; i < peakBars; i++) {
    const a = Math.floor((i * x.length) / peakBars);
    const b = Math.max(a + 1, Math.floor(((i + 1) * x.length) / peakBars));
    let m = 0;
    for (let k = a; k < b && k < x.length; k++) {
      const av = Math.abs(x[k]);
      if (av > m) m = av;
    }
    wavePeaks[i] = roundN(m, 3);
  }

  const detectedRegime = isCatHiss
    ? "hiss"
    : isCatPurr
      ? "purr"
      : speciesId === "wolf"
        ? meanRough > 0.45
          ? "bark/growl"
          : "howl/whine"
        : speciesId === "songbird"
          ? meanRough > 0.48
            ? "buzz"
            : "chirp/flute"
          : "meow";

  return {
    speciesId,
    body,
    call: {
      pitchRef: roundN(medianF0, 1),
      duration: roundN(keys.length > 0 ? keys[keys.length - 1].t : duration, 3),
      keys,
      wavePeaks,
    },
    diagnostics: {
      voicedRatio: roundN(voicedRatio, 2),
      medianF0Hz: roundN(medianF0, 1),
      centroidHz: roundN(medianCentroid, 0),
      trimmedDurationSec: roundN(duration, 2),
      detectedRegime,
      matchedBreedId: matched.breed.id,
      matchedBreedConfidence: matched.confidence,
    },
  };
}
