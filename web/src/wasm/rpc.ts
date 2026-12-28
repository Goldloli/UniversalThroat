import type { ChimeraExports } from "./chimera.ts";

const enc = new TextEncoder();
const dec = new TextDecoder();

/** Same JSON ABI for build-time scores and the Studio's live WASM instance. */
export function callEngine<T>(e: ChimeraExports, fn: string, args: Record<string, unknown>): T {
  const bytes = enc.encode(JSON.stringify({ fn, ...args }));
  const p = e.chimera_alloc(bytes.length);
  new Uint8Array(e.memory.buffer, p, bytes.length).set(bytes);
  const status = e.chimera_call(p, bytes.length);
  e.chimera_free(p, bytes.length);
  const out = dec.decode(new Uint8Array(e.memory.buffer, e.chimera_result_ptr(), e.chimera_result_len()));
  const v = JSON.parse(out);
  if (status !== 0) throw new Error(`engine ${fn}: ${v.error}`);
  return v as T;
}
