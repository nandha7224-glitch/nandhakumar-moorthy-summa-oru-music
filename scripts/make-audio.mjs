/**
 * Synthesises the two original CC0 tracks that NANDHA LISTERN Studio releases
 * with download permission. Everything here is generated from scratch, so the
 * studio owns the recording outright and can license it as CC0.
 *   node scripts/make-audio.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";

const SR = 22050;

function synth({ root, notes, seconds, out }) {
  const frames = Math.floor(SR * seconds);
  const buffer = new Float32Array(frames);

  const scale = [0, 2, 4, 7, 9, 12, 14, 16]; // Mohanam / pentatonic flavoured
  const seq = notes.map((degree) => root * Math.pow(2, scale[degree % scale.length] / 12));

  const noteLen = Math.floor(SR * 0.55);
  seq.forEach((freq, noteIndex) => {
    const start = Math.floor(noteIndex * noteLen * 0.82);
    for (let i = 0; i < noteLen * 1.25; i += 1) {
      const index = start + i;
      if (index >= frames) break;
      const t = i / SR;
      const envelope = Math.min(1, t / 0.02) * Math.exp(-2.6 * t);
      const tone =
        Math.sin(2 * Math.PI * freq * t) * 0.55 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.16 +
        Math.sin(2 * Math.PI * freq * 3 * t) * 0.06;
      buffer[index] += tone * envelope * 0.5;
    }
  });

  // tanpura-like drone on Sa and Pa
  const sa = root / 2;
  const pa = (root / 2) * 1.5;
  for (let i = 0; i < frames; i += 1) {
    const t = i / SR;
    const swell = 0.1 + 0.06 * Math.sin(2 * Math.PI * 0.12 * t);
    buffer[i] += Math.sin(2 * Math.PI * sa * t) * swell * 0.5;
    buffer[i] += Math.sin(2 * Math.PI * pa * t) * swell * 0.28;
  }

  // gentle feedback delay for space
  const delay = Math.floor(SR * 0.26);
  for (let i = delay; i < frames; i += 1) {
    buffer[i] += buffer[i - delay] * 0.32;
  }

  // fade in/out and soft clip
  const fade = Math.floor(SR * 0.6);
  for (let i = 0; i < frames; i += 1) {
    let gain = 1;
    if (i < fade) gain = i / fade;
    if (i > frames - fade) gain = (frames - i) / fade;
    buffer[i] = Math.tanh(buffer[i] * gain * 1.15) * 0.82;
  }

  // 16-bit mono PCM WAV
  const dataBytes = frames * 2;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + dataBytes, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SR, 24);
  wav.writeUInt32LE(SR * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < frames; i += 1) {
    const sample = Math.max(-1, Math.min(1, buffer[i]));
    wav.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }

  mkdirSync(new URL("../public/audio/", import.meta.url), { recursive: true });
  writeFileSync(new URL(`../public/${out}`, import.meta.url), wav);
  console.log(`wrote public/${out} (${(wav.byteLength / 1024).toFixed(0)} KB, ${seconds}s)`);
}

synth({
  root: 261.63,
  notes: [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0, 2, 4, 6, 5, 3],
  seconds: 18,
  out: "audio/kurinji-kaatru.wav",
});

synth({
  root: 293.66,
  notes: [4, 5, 6, 7, 6, 5, 4, 2, 0, 2, 4, 5, 4, 3, 2, 0],
  seconds: 18,
  out: "audio/neelambari.wav",
});
