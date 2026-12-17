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
// asetrate*0.92 por sí solo deja la voz MUY lenta (ralentiza el ritmo de habla, no solo el tono): se
// compensa con atempo=1/0.92 para devolver el ritmo natural manteniendo el tono más grave (16-dic, el
// usuario se quejó de "voz super lenta" tras escuchar el render con 20 escenas animadas).
// silenceremove al principio y al final de CADA frase: Lumenon deja relleno de silencio interno en
// bastantes clips, que se sumaba al hueco fijo entre frases y disparaba la regla de 0 silencios >=0.6s
// (67 huecos detectados, el mayor de 1.22s) — recortado aquí, antes del hueco fijo de build_master_audio.mjs.
const FILTER =
  // 16-dic: el usuario dijo que el ritmo seguía sonando muy lento (ese atempo solo igualaba la velocidad
  // original de Lumenon, 0.92*1.087≈1.0). Subido a un 12% más rápido que el original (0.92*1.22≈1.12).
  // 17-dic: seguía sonando lenta. Subido otra vez, a un 24% más rápido que el original (0.92*1.35≈1.24),
  // manteniendo el mismo tono grave (asetrate/bass/treble intactos).
  'asetrate=44100*0.92,aresample=24000,atempo=1.35,bass=g=8:f=130:w=0.7,treble=g=-7:f=2800:w=0.6,' +
  // 5 huecos >=0.6s resistían a pesar de recortar los bordes: eran pausas DENTRO de la frase (un
  // respiro de Lumenon a mitad de la locución), no en el borde del clip — stop_periods=-1 las recorta
  // también, en todo el clip, no solo al principio/final.
  // 17-dic: el usuario oyó "cortes" en la voz — el recorte interno (stop_periods=-1) empalmaba speech
  // directamente sin dejar margen, sonando a corte seco. Se deja mas silencio residual (0.12->0.22, un
  // respiro natural en vez de un tajo) y se añade adeclick al final para suavizar cualquier empalme.
  'silenceremove=start_periods=1:start_threshold=-22dB:start_silence=0.015:detection=peak:' +
  'stop_periods=-1:stop_threshold=-20dB:stop_duration=0.3:stop_silence=0.22:detection=peak,' +
  'areverse,silenceremove=start_periods=1:start_threshold=-22dB:start_silence=0.015:detection=peak,areverse,' +
  'adeclick,afade=t=in:d=0.02,areverse,afade=t=in:d=0.02,areverse';

const files = fs.readdirSync(IN_DIR).filter((f) => f.endsWith('.mp3')).sort();
console.log(`${files.length} frases a procesar`);
for (const f of files) {
  const name = f.replace(/\.mp3$/, '');
  const outPath = path.join(OUT_DIR, name + '.wav');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(IN_DIR, f), '-af', FILTER, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', outPath]);
  console.log('ok', name);
}
console.log('listo');
