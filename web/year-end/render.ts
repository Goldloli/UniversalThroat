/** Render at build time. The browser gets two small, sample-aligned tracks per joke.
 * No client-side WASM, microphone, models, API, or external sample files are needed. */
import { readFileSync } from "node:fs";
import type { ChimeraExports } from "../src/wasm/chimera.ts";
import { callEngine } from "../src/wasm/rpc.ts";
import type { Gesture, Plan, Syllable } from "../src/wasm/types.ts";
import { writeGestures } from "../src/wasm/wire.ts";
import { bar, downbeat, mixRate, songs, type Song, type Mix } from "../src/year-end/songs.ts";

const rate = 48000;
const tau = 2 * Math.PI;

// The third singer harmonizes against the current chord, while the other doubles the lead an octave away.
function harmony(midi: number, chord: number[], above: boolean) {
  for (const distance of [3, 4, 5, 7]) {
    const pitch = midi + (above ? distance : -distance);
    if (chord.some(note => (note - pitch) % 12 === 0)) return pitch;
  }
  return midi;
}

function singer(module: WebAssembly.Module, song: Song, female: number, shift: number, delay: number, count: number, harmonize = false) {
  const instance = new WebAssembly.Instance(module);
  const engine = instance.exports as unknown as ChimeraExports;
  const body = { female, child: 0 };
  const gestures: Gesture[] = [];
  for (const [i, line] of song.lines.entries()) {
    const syllables = callEngine<Syllable[]>(engine, "lyricsToSyllables", { text: line.pinyin });
    if (syllables.length !== line.melody.length || line.beats.length !== syllables.length ||
        line.text.length !== syllables.length || line.beats.reduce((a, b) => a + b) > 4) {
      throw new Error("Invalid syllable timing in " + line.text);
    }
    const notes = syllables.map((syl, j) => {
      const pitch = line.melody[j];
      const midi = harmonize ? harmony(pitch, song.chords[i], female > .5) : pitch;
      return { syl, midi: midi + shift, beats: line.beats[j] };
    });
    const options = { body, bpm: song.bpm, t0: downbeat + i * bar(song) + delay, vibrato: 23 + 12 * female };
    const plan = callEngine<Plan>(engine, "planSong", { notes, options });
    gestures.push(...plan.gestures);
  }

  type Engine = { memory: WebAssembly.Memory } & Record<string, (...args: number[]) => number>;
  const x = instance.exports as unknown as Engine;
  const h = x.engine_new(rate);
  const pcm = new Float32Array(count);
  try {
    x.engine_set_body(h, body.female, body.child);
    const source = new Float64Array(x.memory.buffer, x.engine_values(h), 12);
    source.fill(NaN);
    source[0] = 440 * 2 ** ((song.lines[0].melody[0] + shift - 69) / 12);
    source[2] = 9.1;
    source[4] = .54;
    source[10] = 1;
    x.engine_set_source(h);
    const n = writeGestures(x.memory.buffer, x.engine_records(h), gestures, 4000);
    if (n !== gestures.length) throw new Error("Song exceeds gesture capacity");
    x.engine_schedule(h, n, 0, 1);
    for (let p = 0; p < count; p += 128) {
      const len = Math.min(128, count - p);
      const ptr = x.engine_render(h, len);
      pcm.set(new Float32Array(x.memory.buffer, ptr, len), p);
    }
  } finally {
    x.engine_free(h);
  }
  // Remove DC, bring up diction between held vowels, leave headroom for the band.
  let dc = 0, power = 0;
  for (let i = 0; i < count; i++) {
    dc += .009 * (pcm[i] - dc);
    pcm[i] -= dc;
    power += pcm[i] ** 2;
  }
  const rms = Math.sqrt(power / count);
  if (!(rms > .00001 && rms < 100)) throw new Error("Invalid voice track for " + song.id);
  let env = rms * rms;
  for (let i = 0; i < count; i++) {
    env += (pcm[i] ** 2 - env) * (pcm[i] ** 2 > env ? .0016 : .00017);
    pcm[i] = .66 * Math.tanh(.55 * pcm[i] / Math.sqrt(.29 * rms * rms + env));
  }
  return pcm;
}

// Original accompaniment. A plucked electric piano, short bass, kick, hats and handclaps.
// Leave a beat of silence before the punchline. Midnight interrupts it with a notification.
function band(song: Song, count: number) {
  const out = new Float32Array(count);
  const beat = 60 / song.bpm;
  let seed = 5317;
  const noise = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1);
  function hit(pos: number, duration: number, fn: (t: number) => number) {
    const start = Math.round(pos * rate);
    for (let i = start; i < Math.min(count, start + duration * rate); i++) {
      const t = (i - start) / rate;
      out[i] += fn(t) * Math.min(1, t * 1200, (duration - t) * 70);
    }
  }
  function key(pos: number, midi: number, length: number, gain: number, decay: number) {
    const w = tau * 440 * 2 ** ((midi - 69) / 12);
    hit(pos, length, t => gain * Math.exp(-decay * t) *
      (Math.sin(w * t + .68 * Math.exp(-14 * t) * Math.sin(w * t * 2)) + .23 * Math.sin(2.002 * w * t)));
  }
  function clap(at: number) {
    let last = 0;
    hit(at, .19, t => {
      const x = noise();
      const y = x - last;
      last = x;
      return .095 * y * (Math.exp(-23 * t) + (t < .029 ? Math.exp(-270 * (t % .009)) : 0));
    });
  }
  key(0, song.chords[0][2] + 12, .23, .085, 14);
  key(.085, song.chords[0][3] + 12, .28, .08, 12);
  for (const [i, [root, ...chord]] of song.chords.entries()) {
    const at = downbeat + i * 4 * beat;
    for (const b of i === 1 ? [0, 1, 2] : [0, 1, 2, 3]) {
      const p = at + beat * b;
      if (b % 2 === 0) {
        hit(p, .31, t => .28 * Math.exp(-12 * t) * Math.sin(tau * (51 * t + 2.8 * (1 - Math.exp(-47 * t)))));
        key(p, root + (b === 2 && i !== 2 ? 7 : 0), 1.23 * beat, .154, 3.9);
      } else clap(p);
      hit(p + .5 * beat, .084, t => .047 * noise() * Math.exp(-47 * t));
    }
    for (const b of i === 1 ? [0, 1.5] : i === 2 ? [0, 1.5, 2.5, 3.5] : [0, .75, 1.5, 2.5, 3.25]) {
      chord.forEach((m, j) => key(at + beat * b + j * .009, m, .51, .052, b === 0 ? 5 : 8));
    }
  }
  if (song.id === "midnight") {
    key(downbeat + 7 * beat, 83, .42, .145, 7);
    key(downbeat + 7.22 * beat, 88, .4, .12, 7);
  }
  return out;
}

// Log-companded mono samples. Delta-free seeking and no platform-specific codec needed.
function pack(pcm: Float32Array) {
  const data = Buffer.alloc(pcm.length / 2);
  // 31-tap windowed low pass before 2:1 decimation.
  const filter = Array.from({length: 31}, (_, k) => {
    const t = k - 15;
    return t === 0 ? .44 : Math.sin(.44 * Math.PI * t) / (Math.PI * t) * (.54 + .46 * Math.cos(Math.PI * t / 15));
  });
  for (let i = 0; i < data.length; i++) {
    let sample = 0;
    for (let k = 0; k < filter.length; k++) sample += (pcm[2 * i + k - 15] ?? 0) * filter[k];
    const value = Math.tanh(sample) * Math.min(1, (data.length - i) / 3000);
    data[i] = 128 + Math.round(127 * Math.sign(value) * Math.log1p(255 * Math.abs(value)) / Math.log(256));
  }
  return data.toString("base64");
}

export async function render(index: number): Promise<Mix> {
  const module = await WebAssembly.compile(readFileSync("src/wasm/chimera.wasm"));
  const song = songs[index];
  const size = 2 * Math.ceil((downbeat + 3 * bar(song) + .46) * mixRate);
  const lead = singer(module, song, song.female, 0, 0, size);
  const high = singer(module, song, .98, song.female > .5 ? .11 : 12.08, .019, size, song.female > .5);
  const low = singer(module, song, .02, song.female > .5 ? -12.05 : -.13, .037, size, song.female <= .5);
  const music = band(song, size);
  for (let i = 0; i < size; i++) {
    const ensemble = (high[i] + low[i]) * .58;
    high[i] = ensemble + (high[i - 2617] ?? 0) * .16 + (high[i - 4519] ?? 0) * .09;
    lead[i] = .80 * lead[i] + 1.22 * music[i] + (lead[i - 3631] ?? 0) * .11 + (lead[i - 5309] ?? 0) * .06;
  }
  return { solo: pack(lead), chorus: pack(high) };
}
