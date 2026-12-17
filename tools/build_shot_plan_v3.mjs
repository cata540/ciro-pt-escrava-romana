// Plan de planos v3: UNA imagen por frase (data/guion_index.json <-> assets/img/v3/<name>.png),
// así lo narrado SIEMPRE corresponde a lo mostrado (16-dic, fin del reparto por tiempo even-split).
// Bocadillo en CASI TODA frase (densidad real de la competencia, medida fotograma a fotograma),
// con extracción genérica (no reglas a mano por frase) para no dejar huecos.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const {totalDur, items} = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'guion_timeline.json'), 'utf8'));
const IMG_DIR = path.join(ROOT, 'assets', 'img', 'v3');

const NOMES = ['Veturia', 'Fausto', 'Marco', 'Caio', 'Prisca', 'Clódia', 'Messina', 'Siracusa', 'Sicília'];
const NUM_PALAVRAS = /\b(um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento|duzent[oa]s|trezent[oa]s|quatrocent[oa]s|mil)\b/i;

function extrairNumero(t) {
  // 16-dic: el corte ciego a 22 caracteres partía palabras por la mitad ("uma escrava pertence ao d",
  // "Um homem a leva numa mul") — el mismo bug de fondo que fallbackCorto. Ahora corta siempre en
  // un límite de palabra completa, nunca a mitad.
  const m = t.match(new RegExp(NUM_PALAVRAS.source + '[^.?!—]{0,26}', 'i'));
  if (!m) return null;
  let texto = m[0].trim().replace(/[,;]$/, '');
  if (texto.length > 22) {
    texto = texto.slice(0, 22).replace(/\s+\S*$/, '');
  }
  // nunca terminar en preposición/conjunción/contração suelta
  texto = texto.replace(/\s+(de|da|do|das|dos|e|que|o|a|os|as|na|no|nas|nos|num|numa|nuns|numas|um|uma|ao|à|em)$/i, '').replace(/[,;]$/, '');
  return texto || null;
}
function extrairIdade(t) {
  const m = t.match(/[Aa]os?\s+(\d+)\s+anos?/);
  return m ? `${m[1]} anos` : null;
}
function extrairCitado(t) {
  const m = t.match(/[—-]\s*([^—"]{6,60})$/) || t.match(/"([^"]{4,60})"/);
  return m ? `"${m[1].trim()}"` : null;
}
function extrairNome(t) {
  for (const n of NOMES) if (new RegExp(`\\b${n}\\b`).test(t)) return n;
  return null;
}
function fallbackCorto(t) {
  const palavras = t.replace(/^(Você|Sua mãe|Ela|Ele|Um|Uma|E |Mas |Não|Já)\s+/i, '').split(/\s+/);
  return palavras.slice(0, 4).join(' ').replace(/[,.;:]$/, '');
}

// 16-dic: o fallback de "primeiras 4 palavras soltas" lia-se cortado/sem sentido ("uma frase que
// você só vai", "Os escravos cantam enquanto") — pior que não ter etiqueta nenhuma. No real
// (Ciro) o bocadillo SEMPRE é um dado concreto (idade, nome, cifra, frase citada); quando a frase
// não tem nada disso, é melhor não mostrar nada que mostrar um pedaço quebrado.
function gerarLabel(text) {
  return extrairIdade(text) || extrairNome(text) || extrairCitado(text) || extrairNumero(text) || null;
}

const FOCI = ['center', 'top', 'bottom', 'left', 'right'];
// 16-dic: comprobado con fotogramas reales (cada 2s) — Ciro NO rota las 4 esquinas; los bocadillos
// van casi siempre arriba, centrados sobre el personaje, apilados verticalmente si hay varios a la
// vez. 'top-left'/'top-right' solo de vez en cuando, nunca abajo.
const LABEL_POSITIONS = ['top-center', 'top-center', 'top-center', 'top-left', 'top-center', 'top-right', 'top-center'];
const NEGACAO = /\bnunca\b|\bjamais\b|\bnão\s|\bsem\b/i;

// 16-dic: se probó agrupar varias frases bajo una sola imagen (como se creyó ver en 2 fotogramas
// sueltos del vídeo de Ciro) pero al medir TODO el vídeo real con detección de cortes de escena
// (256 cortes, 3.9-4.2s de media) se confirmó que su ritmo es igual al nuestro — una imagen nueva
// cada 4-5s. Se revierte: vuelve a ser una imagen por frase, sin agrupar.
// 17-dic: ~119 fotos (escenas 2,4,5,6,7,8) salieron con la MISMA postura agachada/inclinada — el
// arreglo de raíz (postura forzada) está en gen_shots_v3.mjs pero regenerarlas cuesta dinero y el
// usuario ha dicho que no por ahora. Mientras tanto, sin gastar nada: se invierte en espejo la mitad
// de esas fotos (alternando) y se les da un zoom/paneo más fuerte y variado, para que la MISMA pose
// no se lea como el mismo plano calcado al verlo seguido.
const ESCENAS_POSE_REPETIDA = new Set([2, 4, 5, 6, 7, 8]);

const shots = [];
const labels = [];
let fi = 0;
let lastLabelEnd = -10;
let labelsPuladas = 0;
for (const it of items) {
  const imgPath = path.join(IMG_DIR, it.name + '.png');
  if (!fs.existsSync(imgPath)) { console.log('FALTA imagen', it.name); continue; }
  const focus = FOCI[fi % FOCI.length];
  const posible = ESCENAS_POSE_REPETIDA.has(it.scene);
  const flip = posible && fi % 2 === 1;
  const zoomFrom = posible ? 1.05 + 0.15 * (fi % 3) : 1.0 + 0.1 * (fi % 3);
  const rawDelta = posible ? 0.22 + 0.08 * (fi % 2) : 0.12 + 0.04 * (fi % 2);
  // 17-dic: el usuario vio zooms bruscos — 49 planos duran <1.5s y comprimian el MISMO salto de zoom
  // que uno de 10s, saliendo como un golpe de zoom en vez de un barrido suave. Limita el delta a una
  // velocidad fija (~0.055/s), asi un plano corto apenas se mueve y uno largo conserva el barrido entero.
  const delta = Math.min(rawDelta, 0.015 + it.dur * 0.045);
  const zoomTo = zoomFrom + delta;
  shots.push({kind: 'img', img: `v3/${it.name}`, durSec: it.dur, focus, zoomFrom: +zoomFrom.toFixed(2), zoomTo: +zoomTo.toFixed(2), flip, startAt: it.start});
  fi++;

  const kw = gerarLabel(it.text);
  // casi toda frase lleva bocadillo (como la competencia); solo se salta si la frase es muy corta
  // (<=1.3s: no da tiempo a leer nada) o si pisa el final del bocadillo anterior.
  const dur = it.end - it.start;
  if (kw && dur > 1.3 && it.start - lastLabelEnd > 0.35) {
    const end = +Math.min(it.start + Math.max(1.6, dur * 0.85), it.end).toFixed(2);
    const pos = LABEL_POSITIONS[labels.length % LABEL_POSITIONS.length];
    const variant = (NEGACAO.test(kw) || /^"/.test(kw)) ? 'highlight' : 'normal';
    labels.push({text: kw, start: +(it.start + 0.1).toFixed(2), end, pos, variant});
    lastLabelEnd = end;
  } else {
    labelsPuladas++;
  }
}

// 17-dic: el usuario rechazó el reparto por escena (CTA 1 salía sobre el minuto 4, demasiado tarde,
// y encima duraba la escena entera, 90-140s en pantalla sin moverse). Regla fija de CLAUDE.md: CTA 1
// al minuto 1:00, el 2º a mitad del video, el 3º cerca del final — cada uno un pop-up breve (8s), no
// una escena entera.
const CTA_DUR = 8;
const ctaAt = (t) => ({start: +Math.max(0, t).toFixed(2), end: +Math.min(totalDur, t + CTA_DUR).toFixed(2)});
const SUBSCRIBE_CUES = [ctaAt(60), ctaAt(totalDur / 2), ctaAt(totalDur - 30)];

fs.writeFileSync(path.join(ROOT, 'data', 'shot_plan.json'), JSON.stringify({totalDur, shots, labels, subscribeCues: SUBSCRIBE_CUES}, null, 1));
console.log(`${shots.length} planos, ${labels.length} etiquetas (${labelsPuladas} frases sin bocadillo), ${SUBSCRIBE_CUES.length} CTAs, duração ${totalDur.toFixed(1)}s`);
