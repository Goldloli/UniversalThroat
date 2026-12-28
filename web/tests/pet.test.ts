import { expect, test } from "bun:test";
import { wasmModule } from "./harness.ts";
import { describe as features, example, alternatives, rate, render, fit } from "../src/pet/voice.ts";

test("silence cannot produce a profile", () => {
  const silent = { pcm: new Float32Array(rate), sampleRate: rate };
  expect(features(silent)).toBeNull();
  expect(() => fit(wasmModule, [silent])).toThrow();
});

test("the new score has no dependence on the original samples after fitting", () => {
  const reference = { pcm: render(wasmModule, example, [[0, .88]]), sampleRate: rate };
  const { profile, used } = fit(wasmModule, [reference, reference, { pcm: new Float32Array(1), sampleRate: rate }]);
  expect(used).toBe(2);
  expect(Math.abs(profile.pitch - example.pitch)).toBeLessThan(50);
  reference.pcm.fill(0);
  const solo = render(wasmModule, profile);
  const rms = (x: Float32Array) => Math.sqrt(x.reduce((sum, n) => sum + n * n, 0) / x.length);
  expect(rms(solo)).toBeGreaterThan(.07);
  for (const other of alternatives(profile)) {
    expect(other.pitch).toBe(profile.pitch);
    const audio = render(wasmModule, other);
    expect(audio.length).toBe(solo.length);
    expect(Math.abs(rms(audio) - rms(solo))).toBeLessThan(.02);
    expect(audio.some((n, i) => Math.abs(n - solo[i]) > .01)).toBeTrue();
  }
}, 20000);
