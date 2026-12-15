// Genera ilustraciones estilo "cómic histórico" (acabado pintado cálido, igual al canal Ciro) con FLUX Pro en fal.ai.
// Clave: FAL_KEY en el .env de ESTE proyecto (o variable de entorno). La clave nunca se imprime.
// Uso: node tools/gen_images.mjs [id ...]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'assets', 'img', 'raw');
fs.mkdirSync(OUT, {recursive: true});
const GASTO_F = path.join(ROOT, 'assets', 'img', 'gasto_fal.json');
const PRECIO = 0.05; // $ aprox por imagen flux-pro/v1.1 (1 MP)
const TOPE_VIDEO = 6.0; // $ máximo para todo el vídeo (≈120 imágenes) — vídeo completo de 20 escenas
const MAX_IMG = Number(process.env.MAX_IMG || 40); // tope por ejecución

function leerEnv() {
  const f = path.join(ROOT, '.env');
  if (!fs.existsSync(f)) return {};
  const env = {};
  for (const linea of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !linea.trim().startsWith('#')) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return env;
}
const FAL_KEY = (process.env.FAL_KEY || leerEnv().FAL_KEY || '').trim();
if (!FAL_KEY) throw new Error('Falta FAL_KEY: ponla en el archivo .env de este proyecto (FAL_KEY=...)');

// Estilo calcado de los fotogramas reales del vídeo de Ciro (s8mcsRiNnug): ilustración tipo "visual novel"/
// cutscene de videojuego histórico — contorno de tinta visible en los personajes, sombreado plano con
// degradados suaves, paleta TERROSA Y APAGADA (nada de brillo dorado saturado), personajes en poses
// estáticas frontales o de 3/4, cámara fija tipo escenario de teatro, nunca fotorrealista ni pintura texturizada.
const ESTILO =
  'historical comic illustration style: clean black ink outlines around characters, flat cel-shaded colors, ' +
  'muted dusty ochre and brown color palette, static illustrated character poses, simple backgrounds, 16:9 composition';

const ESCENAS = {
  s01_fazenda: 'wide establishing shot of a large Roman farming estate (villa rustica) south of Rome, 1st century AD, olive groves and vineyards at dawn, small slave cabins in the foreground, a few enslaved field workers and sheep, warm sunrise light',
  s01_parto: 'Ancient Rome: a young woman lying on straw inside a humble farm cabin, just after giving birth, an older woman crouching beside her holding a newborn baby wrapped in cloth, oil lamp light, clay jars nearby',
  s02_registro: 'close-up of a Roman farm overseer (vilicus) writing in a wax tablet account ledger next to clay amphorae and goats in a storeroom, stern expression, warm interior light',
  s03_infancia: 'a small barefoot slave girl child collecting fallen olives one by one into a basket bigger than her, Roman olive grove, warm afternoon light',
  s01_aviso: 'Ancient Rome: a young slave boy running urgently across a farm courtyard towards a stern-looking farm overseer (vilicus) standing near a storeroom, motion lines suggesting he is running fast to deliver news',
  s01_limpieza: 'close-up inside a humble Roman farm cabin: an elderly woman midwife with grey hair in a headscarf, feminine face, turning and wiping a crying newborn baby clean with a cloth, oil lamp light, straw bedding, the baby mid-cry with mouth open',
  s02_bezerro: 'close-up Roman farm storeroom: a brown cow licking a newborn calf, straw and clay jars around, warm lamp light, maternal farm animal scene',

  // --- Escena 2: mãe conta sobre o pai ---
  s02_mae_cabana: 'inside a humble Roman farm cabin at dusk, a young enslaved mother with dark hair in a simple braid, plain brown tunic, sitting on a straw mat holding her small daughter close, oil lamp light, other enslaved women in the background smiling faintly',

  // --- Escena 3: infância, marcos de idade ---
  s03_azeitonas: 'a small barefoot Roman slave girl, around 3 years old, dark hair, plain tunic, crouching to collect fallen olives one by one into a wicker basket bigger than herself, olive grove, warm afternoon light',
  s03_agua_vara: 'a Roman slave child around 5 years old carrying a heavy water bucket across a farm yard, an overseer behind her holding a thin willow switch, tense atmosphere, dusty courtyard',
  s03_venda_menino: 'ancient Roman farm scene: a small boy slave being led to a horse-drawn cart while a man counts coins, other slave children watching silently in the background, dusty rural road, somber mood',

  // --- Escena 4: amizade com Tito ---
  s04_noite_verao: 'Roman farm at summer dusk, enslaved families gathered outside their cabins, a man playing a simple flute, barefoot children dancing in the dust, warm golden light, joyful but humble atmosphere',
  s04_cavalinho: "close-up of two Roman slave children sitting on the ground at night, an older boy with prominent ears handing a small hand-carved wooden horse toy to a young girl with a braid, warm firelight, tender friendship moment",

  // --- Escena 5: mercado de escravos ---
  s05_feitor_tabua: 'a stern Roman farm overseer (vilicus) walking past slave cabins holding a wax tablet, counting and writing, a young enslaved woman standing by a doorway watching him nervously, dusty courtyard',
  s05_mercado_estrado: 'ancient Roman slave market at Puteoli: a young woman standing on a raised wooden platform, oiled skin visible, a wooden sign with text hanging from her neck, several Roman men inspecting other slaves nearby, busy market square background',
  s05_publio_compra: 'close-up ancient Roman slave market: a thin man in a fine wool tunic inspecting the teeth of a young enslaved woman on an auction platform, counting coins into another man\'s hand, transactional cold expression',

  // --- Escena 6: nova propriedade, villa, cozinha ---
  s06_vila_imensa: 'wide establishing shot of an enormous Roman villa estate near Capua, vast vineyards stretching to the horizon, grand main house with columns, dozens of small slave quarters, late afternoon light',
  s06_cozinha: 'inside a busy Roman villa kitchen, several enslaved women in clean tunics preparing food around a stone hearth, a young enslaved woman receiving a clean tunic and bread, warm firelight, steam rising from pots',

  // --- Escena 7: hierarquia da vila, ergastulum ---
  s07_ergastulum: 'a dark windowless underground prison beneath a Roman villa courtyard (ergastulum), chained enslaved men sitting on straw in heavy shackles, single shaft of light from a grate above, grim oppressive atmosphere',
  s07_fila_acorrentada: 'a line of chained enslaved men climbing stone steps out of an underground prison at dawn, Roman villa courtyard, overseer with a whip watching, somber grey morning light',

  // --- Escena 9: contubernium, revelação ---
  s09_contubernium: 'inside a small Roman slave cabin at night, a young enslaved woman and an older enslaved man standing awkwardly apart, both avoiding eye contact, a farm overseer standing in the doorway with a wax tablet, tense uncomfortable atmosphere, single oil lamp',

  // --- Escena 10: Rufo, relação forçada ---
  s10_rufo_canto: 'inside a humble Roman slave cabin at night, a strong but gentle-faced enslaved man sitting alone in the far corner away from a young woman, both looking down, sad resigned expressions, single oil lamp casting long shadows',

  // --- Escena 12: primeiro filho, registro ---
  s12_parto_registro: 'inside a Roman slave cabin, a midwife holding up a newborn baby toward lamp light to check its sex, a stern woman overseer sitting nearby with a ledger notebook on her knees writing, the young mother watching anxiously from a straw bed',

  // --- Escena 13: Saturnais ---
  s13_saturnais: 'Roman villa courtyard during the Saturnalia festival at night, torches lit, enslaved people and the villa owner drinking wine together and playing dice, a thin Roman man in fine tunic smiling and raising a cup, temporary festive atmosphere amid humble surroundings',

  // --- Escena 14: Flávia rival ---
  s14_flavia: 'two young enslaved Roman women standing outside adjacent cabins, one older and confident with three young children clustered at her skirt, the other younger holding her belly, tension and rivalry in their expressions, late afternoon light',

  // --- Escena 16: Rufo mutilado, vendido ---
  s16_rufo_mao: "close-up of a Roman vineyard beam fallen across a man's hand, his face contorted in silent pain, other enslaved workers rushing toward him, vineyard rows in the background, dramatic harsh daylight",
  s16_rufo_partida: 'a one-horse cart departing a Roman villa at dawn carrying a solemn enslaved man with a bandaged hand, a young woman watching from a cabin doorway holding a small child, distant smoking volcano on the horizon, somber farewell',

  // --- Escena 17: quarto filho, exigência ---
  s17_exigencia: 'a Roman villa courtyard: a tired-looking enslaved woman around 25 but looking older, standing firmly before a surprised thin man in a fine tunic (villa owner), other enslaved women watching from a distance, tense negotiation moment',

  // --- Escena 18: manumissão, imposto ---
  s18_manumissao: 'ancient Roman forum scene: a magistrate touching a rod to the shoulder of a kneeling enslaved woman as part of a manumission ceremony, a felt liberty cap (pileus) being placed on her head, onlookers in togas, columned building backdrop, solemn formal atmosphere',

  // --- Escena 19: reencontro com Tito ---
  s19_reencontro: 'a bustling Roman marketplace street, a grey-haired man with prominent ears standing before a market stall run by a middle-aged woman with a simple braid, warm recognition on both their faces, baskets of bread and goods around, late afternoon light',
  s19_bolsa_couro: 'close-up on a wooden market stall counter: a weathered leather coin pouch being placed down by an older man\'s hand, a woman\'s hand reaching toward it, warm late afternoon market atmosphere',
};

const args = process.argv.slice(2);
const lista = args.length ? args : Object.keys(ESCENAS);

const gasto = fs.existsSync(GASTO_F) ? JSON.parse(fs.readFileSync(GASTO_F, 'utf8')) : {imagenes: 0, dolares: 0};
let hechas = 0;
for (const id of lista) {
  if (!ESCENAS[id]) { console.log('escena desconocida:', id); continue; }
  const base = path.join(OUT, id);
  if (!process.env.FORCE && ['.png', '.webp', '.jpg'].some((e) => fs.existsSync(base + e))) { console.log('ya existe', id); continue; }
  if (hechas >= MAX_IMG) { console.log('TOPE por ejecución alcanzado'); break; }
  if (gasto.dolares + PRECIO > TOPE_VIDEO) { console.log(`TOPE de gasto alcanzado ($${gasto.dolares.toFixed(2)})`); break; }
  const prompt = `${ESTILO}. Scene: ${ESCENAS[id]}.`;
  let ok = false;
  for (let intento = 1; intento <= 3 && !ok; intento++) {
    try {
      const r = await fetch('https://fal.run/fal-ai/flux-pro/v1.1', {
        method: 'POST',
        headers: {Authorization: `Key ${FAL_KEY}`, 'Content-Type': 'application/json'},
        body: JSON.stringify({prompt, image_size: {width: 1280, height: 720}, num_images: 1, enable_safety_checker: true}),
        signal: AbortSignal.timeout(180000),
      });
      const txt = await r.text();
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${txt.replace(FAL_KEY, '***').slice(0, 300)}`);
      const j = JSON.parse(txt);
      const url = j.images?.[0]?.url;
      if (!url) throw new Error('respuesta sin imagen: ' + txt.slice(0, 300));
      const d = await fetch(url);
      const buf = Buffer.from(await d.arrayBuffer());
      const ct = d.headers.get('content-type') ?? '';
      const ext = ct.includes('png') ? '.png' : ct.includes('webp') ? '.webp' : '.jpg';
      fs.writeFileSync(base + ext, buf);
      gasto.imagenes++; gasto.dolares = +(gasto.dolares + PRECIO).toFixed(3); hechas++;
      fs.writeFileSync(GASTO_F, JSON.stringify(gasto, null, 1));
      console.log(`ok ${id} (${(buf.length / 1024).toFixed(0)} KB) · gasto acumulado ≈ $${gasto.dolares.toFixed(2)}`);
      ok = true;
    } catch (e) {
      console.log(`${id} intento ${intento}: ${String(e.message ?? e).slice(0, 300)}`);
      if (/HTTP (401|403)/.test(String(e.message))) process.exit(1);
      await new Promise((res) => setTimeout(res, 3000 * intento));
    }
  }
  if (!ok) console.log(`FALLÓ ${id}`);
}
console.log(`fin: ${hechas} imágenes nuevas · gasto acumulado ≈ $${gasto.dolares.toFixed(2)} (tope $${TOPE_VIDEO})`);
