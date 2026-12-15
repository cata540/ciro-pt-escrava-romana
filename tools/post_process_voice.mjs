// Aplica a cada frase cruda de Lumenon el EQ/pitch/ritmo ya validado y aprobado por el usuario (15-dic):
// más grave (asetrate 0.92 + bass/treble) y un poco más rápida (atempo 1.20).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const IN_DIR = path.join(ROOT, 'data', 'voice_raw');
const OUT_DIR = path.join(ROOT, 'data', 'voice_final');
fs.mkdirSync(OUT_DIR, {recursive: true});

// Lumenon entrega los mp3 a 44100Hz (NO 24000: ese fue el bug del primer lote — asetrate asumía 24000 y
// machacaba el tono/velocidad reales, dejando la voz ininteligible). asetrate debe partir de la tasa REAL.
const FILTER = 'asetrate=44100*0.92,aresample=24000,bass=g=8:f=130:w=0.7,treble=g=-7:f=2800:w=0.6,atempo=1.20';

const files = fs.readdirSync(IN_DIR).filter((f) => f.endsWith('.mp3')).sort();
console.log(`${files.length} frases a procesar`);
for (const f of files) {
  const name = f.replace(/\.mp3$/, '');
  const outPath = path.join(OUT_DIR, name + '.wav');
  if (fs.existsSync(outPath)) continue;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(IN_DIR, f), '-af', FILTER, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', outPath]);
  console.log('ok', name);
}
console.log('listo');
