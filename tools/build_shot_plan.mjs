// Genera el plan de planos (corte cada ~3-4s, según guion), las etiquetas (bocadillos) y los CTAs,
// a partir de data/guion_timeline.json (tiempos reales de la voz final).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const {totalDur, items} = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'guion_timeline.json'), 'utf8'));

// Assets por escena: 'img:<id>' (foco/zoom se asigna rotando) o 'video:<id>' (clip animado, dura lo que dure el mp4).
const SCENE_ASSETS = {
  1: ['img:s01_fazenda', 'img:s01_parto', 'img:s01_limpieza', 'video:s01_aviso', 'img:s02_registro', 'img:s02_bezerro'],
  2: ['img:s02_mae_cabana'],
  3: ['img:s03_azeitonas', 'img:s03_agua_vara', 'img:s03_venda_menino'],
  4: ['img:s04_noite_verao', 'img:s04_cavalinho'],
  5: ['img:s05_feitor_tabua', 'img:s05_mercado_estrado', 'img:s05_publio_compra'],
  6: ['img:s06_vila_imensa', 'img:s06_cozinha'],
  7: ['img:s07_ergastulum', 'img:s07_fila_acorrentada'],
  8: ['img:s07_ergastulum'],
  9: ['img:s09_contubernium'],
  10: ['img:s10_rufo_canto'],
  11: ['img:s09_contubernium', 'img:s10_rufo_canto'],
  12: ['img:s12_parto_registro'],
  13: ['video:s13_saturnais', 'img:s12_parto_registro'],
  14: ['img:s14_flavia'],
  15: ['img:s14_flavia'],
  16: ['video:s16_rufo_mao', 'img:s16_rufo_partida'],
  17: ['img:s17_exigencia'],
  18: ['img:s18_manumissao'],
  19: ['img:s19_reencontro', 'img:s19_bolsa_couro'],
  20: ['img:s19_reencontro'],
};

const FOCI = ['center', 'top', 'bottom', 'left', 'right'];
const videoDurCache = {};
function videoDur(id) {
  if (videoDurCache[id]) return videoDurCache[id];
  const p = path.join(ROOT, 'public', 'video', id + '.mp4');
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', p]).toString().trim();
  return (videoDurCache[id] = Number(out));
}

// palabras clave para las etiquetas (bocadillos): términos propios / históricos del guion.
const KEYWORDS = [
  'Camila', 'Tito', 'Rufo', 'Públio', 'Flávia', 'Columela', 'contubernium', 'ergastulum', 'Saturnais',
  'Puteoli', 'Cápua', 'feitor', 'vilicus', 'manumissão', 'vigésima parte', 'registro', 'cavalinho',
  'livro de contas', 'quatrocentos escravos', 'três filhos', 'quatro filhos', 'mina de enxofre',
  'gorro de feltro', 'imposto', 'dívidas', 'mercado de escravos', 'tábua de cera', 'Saturnalia',
];

function pickLabel(text) {
  for (const kw of KEYWORDS) {
    if (text.includes(kw)) return kw;
  }
  return null;
}

// agrupa items por escena
const scenes = [];
let cur = null;
for (const it of items) {
  if (!cur || cur.scene !== it.scene) {
    cur = {scene: it.scene, start: it.start, end: it.end, items: [it]};
    scenes.push(cur);
  } else {
    cur.end = it.end;
    cur.items.push(it);
  }
}

// cubre también los silencios entre escenas (si no, quedan ~0.75s de pantalla negra en cada corte):
// cada escena "ocupa" visualmente desde donde terminó la anterior hasta donde empieza la siguiente.
scenes[0].visStart = 0;
scenes[scenes.length - 1].visEnd = totalDur;
for (let i = 0; i < scenes.length - 1; i++) {
  const mid = (scenes[i].end + scenes[i + 1].start) / 2;
  scenes[i].visEnd = mid;
  scenes[i + 1].visStart = mid;
}

const shots = [];
const labels = [];
const MIN_SHOT = 3.0, MAX_SHOT = 3.8;

for (const sc of scenes) {
  const assets = SCENE_ASSETS[sc.scene] || ['img:s01_fazenda'];
  sc.start = sc.visStart;
  sc.end = sc.visEnd;
  const sceneDur = sc.end - sc.start;
  let t = sc.start;
  let ai = 0, fi = 0;
  // coloca primero cualquier 'video' del listado una vez, al principio de la escena
  const videoAsset = assets.find((a) => a.startsWith('video:'));
  if (videoAsset) {
    const id = videoAsset.split(':')[1];
    const d = Math.min(videoDur(id), sceneDur);
    shots.push({kind: 'video', src: `video/${id}.mp4`, durSec: +d.toFixed(3), playbackRate: 1, startAt: +t.toFixed(3)});
    t += d;
  }
  const imgAssets = assets.filter((a) => a.startsWith('img:')).map((a) => a.split(':')[1]);
  if (imgAssets.length === 0) imgAssets.push('s01_fazenda');
  while (t < sc.end - 0.05) {
    const remain = sc.end - t;
    const d = remain < MAX_SHOT * 1.4 ? remain : MIN_SHOT + (ai % 2) * 0.5;
    const img = imgAssets[ai % imgAssets.length];
    const focus = FOCI[fi % FOCI.length];
    const zoomFrom = 1.0 + 0.1 * (fi % 3);
    const zoomTo = zoomFrom + 0.08 + 0.02 * (ai % 2);
    shots.push({kind: 'img', img, durSec: +Math.min(d, remain).toFixed(3), focus, zoomFrom: +zoomFrom.toFixed(2), zoomTo: +zoomTo.toFixed(2), startAt: +t.toFixed(3)});
    t += Math.min(d, remain);
    ai++; fi++;
  }
  // etiquetas (bocadillos): cada frase de la escena que tenga una palabra clave (no solo la primera)
  let lastLabelEnd = -10;
  for (const it of sc.items) {
    const kw = pickLabel(it.text);
    if (kw && it.start - lastLabelEnd > 1.0) {
      const end = +Math.min(it.start + 1.8, it.end).toFixed(2);
      labels.push({text: kw, start: +(it.start + 0.15).toFixed(2), end});
      lastLabelEnd = end;
    }
  }
}

// CTAs: escenas 8, 15, 20 (ya confirmadas en el guion aprobado)
const cta = (n) => {
  const sc = scenes.find((s) => s.scene === n);
  return sc ? {start: +sc.start.toFixed(2), end: +sc.end.toFixed(2)} : null;
};
const SUBSCRIBE_CUES = [cta(8), cta(15), cta(20)].filter(Boolean);

fs.writeFileSync(path.join(ROOT, 'data', 'shot_plan.json'), JSON.stringify({totalDur, shots, labels, subscribeCues: SUBSCRIBE_CUES}, null, 1));
console.log(`${shots.length} planos, ${labels.length} etiquetas, ${SUBSCRIBE_CUES.length} CTAs, duración ${totalDur.toFixed(1)}s`);
