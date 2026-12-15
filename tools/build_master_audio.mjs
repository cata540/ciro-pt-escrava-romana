// Concatena las 149 frases finales con pausas naturales (más larga entre escenas) y genera el mapa de tiempos.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const VOICE_DIR = path.join(ROOT, 'data', 'voice_final');
const OUT_DIR = path.join(ROOT, 'public', 'audio');
fs.mkdirSync(OUT_DIR, {recursive: true});

const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'guion_index.json'), 'utf8'));

const GAP_SENTENCE = 0.38; // pausa entre frases de la misma escena
const GAP_SCENE = 0.75; // pausa al cambiar de escena (respiro narrativo)

function dur(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file]).toString().trim();
  return Number(out);
}

let t = 0;
const timeline = [];
let prevScene = null;
const concatList = [];
for (const item of index) {
  const wav = path.join(VOICE_DIR, item.name + '.wav');
  if (!fs.existsSync(wav)) { console.log('FALTA', item.name); continue; }
  const d = dur(wav);
  if (prevScene !== null && item.scene !== prevScene) {
    t += GAP_SCENE;
  } else if (prevScene !== null) {
    t += GAP_SENTENCE;
  }
  timeline.push({...item, start: +t.toFixed(3), end: +(t + d).toFixed(3), dur: +d.toFixed(3)});
  concatList.push({file: wav, gapBefore: prevScene === null ? 0 : (item.scene !== prevScene ? GAP_SCENE : GAP_SENTENCE)});
  t += d;
  prevScene = item.scene;
}
const totalDur = t;
fs.writeFileSync(path.join(ROOT, 'data', 'guion_timeline.json'), JSON.stringify({totalDur: +totalDur.toFixed(3), items: timeline}, null, 2));

// construye el wav maestro con silencios insertados
const SR = 24000;
const tmpDir = path.join(ROOT, 'data', 'tmp_concat');
fs.mkdirSync(tmpDir, {recursive: true});
const listPath = path.join(tmpDir, 'list.txt');
const lines = [];
for (const c of concatList) {
  if (c.gapBefore > 0) {
    const silName = `sil_${c.gapBefore}.wav`;
    const silPath = path.join(tmpDir, silName);
    if (!fs.existsSync(silPath)) {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `anullsrc=r=${SR}:cl=mono`, '-t', String(c.gapBefore), '-c:a', 'pcm_s16le', silPath]);
    }
    lines.push(`file '${silPath.replace(/'/g, "'\\''")}'`);
  }
  lines.push(`file '${c.file.replace(/'/g, "'\\''")}'`);
}
fs.writeFileSync(listPath, lines.join('\n'));
const masterPath = path.join(OUT_DIR, 'voz_master.wav');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listPath, '-ar', String(SR), '-ac', '1', '-c:a', 'pcm_s16le', masterPath]);

console.log(`duración total: ${totalDur.toFixed(2)}s (${(totalDur / 60).toFixed(2)} min)`);
console.log('master:', masterPath);
