// Música ambiental propia (síntesis, sin licencias) para el test de 30s: pad de cuerdas grave en la menor,
// drone sutil, sin percusión (sería ruido bajo la voz). Mezclada bajita por debajo del narrador.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'data', 'audio');
fs.mkdirSync(OUT, {recursive: true});
const SR = 48000;
const DUR = Number(process.argv[2] || 33);
const N = Math.ceil(DUR * SR);
const TAU = Math.PI * 2;
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
const saw = (ph) => 2 * (ph - Math.floor(ph + 0.5));

// La menor grave: A2, E3, C3 (tríada abierta), evoluciona muy lento
const NOTES = [45, 52, 48];
let lpL = 0, lpR = 0;

const fd = fs.openSync(path.join(OUT, 'music_test.wav'), 'w');
const hdr = Buffer.alloc(44);
const dataBytes = N * 4;
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + dataBytes, 4); hdr.write('WAVEfmt ', 8);
hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22); hdr.writeUInt32LE(SR, 24);
hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(dataBytes, 40);
fs.writeSync(fd, hdr);

const CH = SR * 10;
for (let s0 = 0; s0 < N; s0 += CH) {
  const len = Math.min(CH, N - s0);
  const buf = Buffer.alloc(len * 4);
  for (let i = 0; i < len; i++) {
    const t = (s0 + i) / SR;
    const fadeIn = Math.min(1, t / 3), fadeOut = Math.min(1, (DUR - t) / 4);
    let pad = 0;
    for (const note of NOTES) {
      const f = midi(note);
      pad += (saw(f * t) + saw(f * 1.004 * t + 0.2) * 0.8) * 0.085;
    }
    const cut = 260;
    const al = 1 - Math.exp(-TAU * cut / SR);
    lpL += al * (pad - lpL); lpR += al * (pad - lpR);
    const trem = 0.85 + 0.15 * Math.sin(TAU * 0.08 * t);
    const L = lpL * trem * fadeIn * fadeOut * 0.5;
    const R = lpR * (2 - trem) * fadeIn * fadeOut * 0.5;
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L * 32767))), i * 4);
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R * 32767))), i * 4 + 2);
  }
  fs.writeSync(fd, buf);
}
fs.closeSync(fd);
console.log(`música de prueba: ${DUR}s`);
