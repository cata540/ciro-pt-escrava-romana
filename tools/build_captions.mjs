// Construye los cues de subtítulos palabra-por-palabra (karaoke) a partir de los .json de cada frase
// de voz_edge (word boundaries reales de msedge-tts) + la duración real de cada .wav.
// Salida: data/captions_test.json  [{sentenceId, text, words:[{w,start,end}], start, end}]
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const VOICE_DIR = path.join(ROOT, 'data', 'voice');
const sentences = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'sentences.json'), 'utf8'));

let cursor = 0;
const out = [];
for (const s of sentences) {
  const base = path.join(VOICE_DIR, `s_${String(s.id).padStart(4, '0')}`);
  if (!fs.existsSync(base + '.wav')) continue;
  const dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', base + '.wav']).toString());
  const meta = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
  const lead = fs.existsSync(base + '.lead') ? parseFloat(fs.readFileSync(base + '.lead', 'utf8')) : 0;
  const words = meta.filter((m) => m.Type === 'WordBoundary').map((m) => {
    const t = Math.max(0, m.Data.Offset / 1e7 - lead);
    const d = m.Data.Duration / 1e7;
    return {w: m.Data.text?.Text ?? '', start: cursor + t, end: cursor + t + d};
  });
  out.push({sentenceId: s.id, text: s.text, start: cursor, end: cursor + dur, words});
  cursor += dur;
}
fs.writeFileSync(path.join(ROOT, 'data', 'captions_test.json'), JSON.stringify(out, null, 1));
console.log(`cues: ${out.length} frases, ${out.reduce((a, s) => a + s.words.length, 0)} palabras, ${cursor.toFixed(1)}s totales`);
