// lib/simulation/rng.js
// Repeatable random numbers. The same seed always gives the same numbers,
// so the server can rebuild a run's answers from its seed instead of
// storing them where a student could read them.
import crypto from "crypto";

/** A fresh random seed for a new run. */
export function newSeed() {
  return crypto.randomBytes(12).toString("base64url");
}

/** Random-number generator from a seed string (sha256 -> mulberry32). */
export function makeRng(seed) {
  let a = crypto.createHash("sha256").update(String(seed)).digest().readUInt32LE(0);
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** A value from lo to hi (inclusive) on a grid of `step`. */
    pick(lo, hi, step) {
      const n = Math.round((hi - lo) / step);
      const v = lo + Math.floor(next() * (n + 1)) * step;
      return Math.round(v * 10000) / 10000;
    },
    oneOf(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}
