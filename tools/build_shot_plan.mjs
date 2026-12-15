// Genera el plan de planos (corte cada ~3-4s, según guion), las etiquetas (bocadillos) y los CTAs,
// a partir de data/guion_timeline.json (tiempos reales de la voz final).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const {totalDur, items} = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'guion_timeline.json'), 'utf8'));

// Assets por escena: 'img:<id>' (foco/zoom se asigna rotando) o 'video:<id>' (clip animado, dura lo que dure el mp4).
const SCENE_ASSETS = {
  1: ['img:s01_fazenda', 'img:s01_parto', 'img:s01_limpieza', 'video:s01_aviso', 'img:s02_registro', 'img:s02_bezerro', 'img:s01_registro_livro'],
  2: ['video:s02_mae_trabalho', 'img:s02_mae_cabana', 'img:s02_pai_moinho'],
  3: ['video:s03_azeitonas', 'img:s03_agua_vara', 'img:s03_venda_menino', 'img:s03_tito_ossinhos', 'img:s03_abraco_mae'],
  4: ['video:s04_cavalinho', 'img:s04_noite_verao', 'img:s04_tito_orelhas', 'img:s04_esteira_esconde'],
  5: ['video:s05_mercado_estrado', 'img:s05_feitor_tabua', 'img:s05_publio_compra', 'img:s05_oleo_pele', 'img:s05_cartaz_pescoco', 'img:s05_moedas'],
  6: ['video:s06_cozinha', 'img:s06_vila_imensa', 'img:s06_tunica_limpa', 'img:s06_mulheres_olhar', 'img:s06_barriga_toque'],
  7: ['video:s07_fila_acorrentada', 'img:s07_ergastulum', 'img:s07_velha_aviso', 'img:s07_sino_amanhecer'],
  8: ['video:s08_patio_amanhecer', 'img:s08_corrente_detalhe'],
  9: ['video:s09_estabulo', 'img:s09_contubernium', 'img:s09_rufo_rosto', 'img:s09_feitor_chama', 'img:s09_homem_olhos', 'img:s09_mesma_tenda', 'img:s09_columela_livro', 'img:s09_publio_le'],
  10: ['video:s10_vendida', 'img:s10_rufo_canto', 'img:s10_rufo_rosto2', 'img:s10_mulher_antes'],
  11: ['video:s11_mulheres_silencio', 'img:s11_porta_noite', 'img:s11_dia_seguinte'],
  12: ['video:s12_bebe_lamparina', 'img:s12_parto_registro', 'img:s12_parteira_maos', 'img:s12_contagem_dedos'],
  13: ['video:s13_saturnais', 'img:s13_saturnais_dados', 'img:s13_saturnais_brinde_publio', 'img:s13_crianca_levada', 'img:s13_publio_brinda'],
  14: ['video:s14_flavia_criancas', 'img:s14_flavia', 'img:s14_segunda_filha', 'img:s14_terceiro_morre'],
  15: ['video:s15_vinhas_trabalhadores', 'img:s15_vinhas_tarde'],
  16: ['video:s16_rufo_mao', 'img:s16_rufo_partida', 'img:s16_vulcao_distante', 'img:s16_trave_cai', 'img:s16_mina_enxofre'],
  17: ['video:s17_exigencia', 'img:s17_publio_reacao', 'img:s17_feitor_busca', 'img:s17_mulheres_olhando'],
  18: ['video:s18_manumissao', 'img:s18_gorro_feltro', 'img:s18_magistrado_vara', 'img:s18_formula_recitada', 'img:s18_imposto_moedas', 'img:s18_filhos_ficam'],
  19: ['video:s19_reencontro', 'img:s19_bolsa_couro', 'img:s19_padarias_cestas', 'img:s19_tres_paes', 'img:s19_filho_recomprar', 'img:s19_calculo_preco'],
  20: ['video:s20_despedida', 'img:s20_mercado_tarde'],
};

const FOCI = ['center', 'top', 'bottom', 'left', 'right'];
const videoDurCache = {};
function videoDur(id) {
  if (videoDurCache[id]) return videoDurCache[id];
  const p = path.join(ROOT, 'public', 'video', id + '.mp4');
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', p]).toString().trim();
  return (videoDurCache[id] = Number(out));
}

// etiquetas (bocadillos): datos cortos y naturales (edad, lugar, nombre, cifra), no el término técnico suelto.
// [patrón a buscar en la frase, texto exacto del rótulo]
const KEYWORD_RULES = [
  [/primeiro século/, '1º século d.C.'],
  [/[Cc]amila/, 'Camila, sua mãe'],
  [/[Tt]ito/, 'Tito'],
  [/dez anos/, '10 anos'],
  [/dezessete/, '17 anos'],
  [/Puteoli/, 'Puteoli'],
  [/[Pp]úblio/, 'Públio'],
  [/C[áa]pua/, 'Cápua'],
  [/quatrocentos escravos/, '400+ escravos'],
  [/ergastulum/, 'ergastulum'],
  [/[Rr]ufo/, 'Rufo'],
  [/contubernium/, 'contubernium'],
  [/Columela/, 'Columela (agrônomo romano real)'],
  [/três ou mais filhos/, '3+ filhos = liberdade'],
  [/[Ff]l[áa]via/, 'Flávia'],
  [/três anos antes/, '+3 anos na vila'],
  [/trave esmaga/, 'acidente'],
  [/mina de enxofre/, 'mina de enxofre'],
  [/vinte e cinco anos/, '25 anos'],
  [/quarto filho/, '4º filho'],
  [/magistrado/, 'magistrado'],
  [/gorro de feltro/, 'gorro de feltro (liberta)'],
  [/vig[ée]sima parte/, 'imposto: 1/20 do valor'],
  [/[Aa]nos depois/, 'anos depois'],
  [/trinta e dois anos/, '32 anos'],
  [/cinco filhos/, '5 filhos'],
];

function pickLabel(text) {
  for (const [re, label] of KEYWORD_RULES) {
    if (re.test(text)) return label;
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
const MIN_SHOT = 3.5, MAX_SHOT = 5.0;
const LABEL_POSITIONS = ['top-left', 'top-right', 'bottom-left', 'top-center', 'bottom-right'];

for (const sc of scenes) {
  const assets = SCENE_ASSETS[sc.scene] || ['img:s01_fazenda'];
  sc.start = sc.visStart;
  sc.end = sc.visEnd;
  const sceneDur = sc.end - sc.start;
  let t = sc.start;
  let fi = 0;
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
  // Corte cada ~5s como pide el usuario. Primero se usa cada imagen de la escena UNA vez (orden,
  // sin repetir ninguna); si a la escena le queda tiempo y ya no hay imágenes nuevas, se vuelve a
  // ciclar por las mismas pero con un encuadre (focus/zoom) distinto al de su primer uso, para que
  // nunca se vea literalmente el mismo plano dos veces seguidas.
  const remainDur = sc.end - t;
  const nShots = Math.max(imgAssets.length, Math.ceil(remainDur / MAX_SHOT));
  const perImg = remainDur / nShots;
  for (let i = 0; i < nShots; i++) {
    const img = imgAssets[i % imgAssets.length];
    const pass = Math.floor(i / imgAssets.length); // 0 = primer uso, 1+ = ciclo repetido con otro encuadre
    const focus = FOCI[(fi + pass * 2) % FOCI.length];
    const zoomFrom = 1.0 + 0.1 * ((fi + pass) % 3);
    const zoomTo = zoomFrom + 0.1 + 0.03 * ((fi + pass) % 2);
    shots.push({kind: 'img', img, durSec: +perImg.toFixed(3), focus, zoomFrom: +zoomFrom.toFixed(2), zoomTo: +zoomTo.toFixed(2), startAt: +t.toFixed(3)});
    t += perImg;
    fi++;
  }
  // etiquetas (bocadillos): cada frase de la escena que tenga una palabra clave (no solo la primera)
  // posición rotativa (nunca siempre arriba-izquierda, como pide el usuario)
  let lastLabelEnd = -10;
  for (const it of sc.items) {
    const kw = pickLabel(it.text);
    if (kw && it.start - lastLabelEnd > 1.0) {
      const end = +Math.min(it.start + 1.8, it.end).toFixed(2);
      const pos = LABEL_POSITIONS[labels.length % LABEL_POSITIONS.length];
      labels.push({text: kw, start: +(it.start + 0.15).toFixed(2), end, pos});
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
