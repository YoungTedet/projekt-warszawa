// Rozwarcie ust z nagrania: głośność co 20 ms względem 95. percentyla, 0–255.
export function envelope(b) {
  if (!b.getChannelData) return null; const d = b.getChannelData(0), h = Math.max(1, Math.round(b.sampleRate / 50)), out = new Float32Array(Math.ceil(d.length / h)); for (let i = 0; i < out.length; i++) { let s = 0, n = 0; for (let k = i * h; k < Math.min(d.length, (i + 1) * h); k += 2) { s += d[k] * d[k]; n++; } out[i] = Math.sqrt(s / n); }
  const top = [...out].sort((a, b) => a - b)[Math.floor(out.length * 0.95)] || 1; return Uint8Array.from(out, (v) => Math.min(255, (v / top) * 255));
}
