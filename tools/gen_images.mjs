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

// Descriptor fijo de la protagonista (ella, "você" en el guion) para repetirlo en todas sus apariciones
// y reducir que cambie de cara entre escenas: pelo castaño ondulado, ojos marrones, piel olivácea, rostro ovalado.
const PROTAGONISTA = 'the protagonist woman (consistent appearance across all her appearances): wavy dark brown hair, brown eyes, oval face, light olive skin';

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
  s05_mercado_estrado: 'ancient Roman slave market at Puteoli: a young woman in a modest plain tunic standing on a raised wooden platform, a blank wooden sign with no text hanging from her neck (do not render any letters or words on it), several Roman men inspecting other slaves nearby, busy market square background',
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
  s12_parto_registro: 'historical comic illustration: inside a Roman slave cabin, a midwife gently cradling a swaddled newborn baby wrapped in cloth near lamp light, a stern woman overseer sitting nearby with a wax tablet on her knees scratching a few simple tally notches (no readable letters or paper documents), the young mother watching anxiously from a straw bed, flat cel-shaded comic style',

  // --- Escena 13: Saturnais ---
  s13_saturnais: 'Roman villa courtyard during the Saturnalia festival at night, torches lit, enslaved people and the villa owner drinking wine together and playing dice, a thin Roman man in fine tunic smiling and raising a cup, temporary festive atmosphere amid humble surroundings',

  // --- Escena 14: Flávia rival ---
  s14_flavia: 'two young enslaved Roman women standing outside adjacent cabins, one older and confident with three young children clustered at her skirt, the other younger holding her belly, tension and rivalry in their expressions, late afternoon light',

  // --- Escena 16: Rufo mutilado, vendido ---
  s16_rufo_mao: "close-up of a Roman vineyard beam fallen across a man's hand, his face contorted in silent pain, other enslaved workers rushing toward him, vineyard rows in the background, dramatic harsh daylight",
  s16_rufo_partida: 'a one-horse cart departing a Roman villa at dawn carrying a solemn enslaved man with a bandaged hand, a young woman watching from a cabin doorway holding a small child, distant smoking volcano on the horizon, somber farewell',

  // --- Escena 17: quarto filho, exigência ---
  s17_exigencia: `a Roman villa courtyard: ${PROTAGONISTA}, tired-looking around 25 but looking older, standing firmly before a surprised thin man in a fine tunic (villa owner), other enslaved women watching from a distance, tense negotiation moment`,

  // --- Escena 18: manumissão, imposto ---
  s18_manumissao: 'ancient Roman forum scene: a magistrate touching a rod to the shoulder of a kneeling enslaved woman as part of a manumission ceremony, a felt liberty cap (pileus) being placed on her head, onlookers in togas, columned building backdrop, solemn formal atmosphere',

  // --- Escena 19: reencontro com Tito ---
  s19_reencontro: 'a bustling Roman marketplace street, a grey-haired man with prominent ears standing before a market stall run by a middle-aged woman with a simple braid, warm recognition on both their faces, baskets of bread and goods around, late afternoon light',
  s19_bolsa_couro: 'close-up on a wooden market stall counter: a weathered leather coin pouch being placed down by an older man\'s hand, a woman\'s hand reaching toward it, warm late afternoon market atmosphere',

  // --- Imágenes extra para escenas que tenían solo 1 imagen (demasiada repetición, queja del usuario) ---
  s02_mae_trabalho: 'outdoor scene at a Roman farm: a young enslaved mother with a simple braid teaching her small daughter to grind grain with a hand quern, warm afternoon light, humble rural setting',
  s09_rufo_rosto: "close-up portrait of a strong enslaved Roman man in his thirties, downcast eyes, solemn resigned expression, dim oil lamp light, shallow depth of field",
  s10_rufo_rosto2: `close-up portrait: ${PROTAGONISTA}, young, sitting alone at night, resigned sad expression lit by a single oil lamp, looking down at her hands`,
  s12_parteira_maos: "close-up of an elderly midwife's hands scratching simple tally notches (no readable letters or words) onto a wax tablet by lamp light, a swaddled newborn baby blurred in the background, warm interior light",
  s13_saturnais_dados: 'close-up of enslaved Roman people playing dice and laughing by torchlight during the Saturnalia festival, wine cups on a wooden table, festive warm atmosphere',
  s14_flavia_criancas: 'a confident young Roman enslaved woman surrounded by three small children clinging to her tunic, standing outside a humble cabin, warm late afternoon light, protective expression',
  s17_publio_reacao: "close-up of a thin Roman man in a fine wool tunic (villa owner), surprised and slightly uneasy expression, other enslaved people blurred watching in the background, villa courtyard",
  s18_gorro_feltro: 'close-up of a felt liberty cap (pileus) being placed on the head of a kneeling woman by a magistrate\'s hand, Roman forum columns blurred in background, solemn warm light',
  s20_despedida: `a wide shot of an ancient Roman marketplace street at golden hour, stone columns, ${PROTAGONISTA}, now middle-aged, walking away together with a grey-haired man down a sunlit street lined with stalls, warm nostalgic mood`,

  // --- Tercera ronda: ninguna escena se queda con menos de 3 imágenes distintas ---
  s03_tito_ossinhos: 'two small Roman slave children, barefoot, playing a game with knucklebones (small animal bones) sitting on dusty ground, late afternoon farm light, innocent childhood moment',
  s04_tito_orelhas: "close-up portrait of a thin Roman slave boy around twelve years old, prominent large ears, gentle smile, warm dusk light, farm cabins blurred in background",
  s06_tunica_limpa: 'close-up of hands handing a clean folded tunic and a piece of bread to a young enslaved woman, warm villa kitchen interior, steam from a pot in the background',
  s07_sino_amanhecer: 'wide shot of a Roman villa courtyard at first light, enslaved workers lining up in rows as a bell rings, cold blue-grey dawn light, breath visible in cold air',
  s16_vulcao_distante: 'a one-horse cart on a dusty road at dawn with a smoking volcano visible in the distance, somber muted colors, a figure looking back from the cart',
  s19_padarias_cestas: 'close-up of wicker baskets filled with fresh bread loaves on a Roman market stall counter, warm golden hour light, bustling market sounds implied by motion blur of passersby',

  // --- Cuarta ronda: una imagen por cada momento narrado concreto (cero repetición, pedido explícito del usuario) ---
  s01_registro_livro: 'close-up of a wax tablet ledger page with simple scratched tally marks and lines (no real readable letters or words, just counting notches) next to clay amphorae and goats in a dim Roman storeroom, farm accounting record, warm lamp light',
  s02_pai_moinho: 'a distant enslaved man working at a Roman grain mill, seen from behind, partially obscured by shadow, anonymous and mysterious, dim warm interior light',
  s03_abraco_mae: "a Roman enslaved mother embracing her young daughter tightly at night outside a humble cabin, intense protective expression, moonlit warm light",
  s04_esteira_esconde: 'close-up of a small child\'s hand hiding a carved wooden toy horse under a straw sleeping mat, intimate warm firelight, secretive gesture',
  s05_oleo_pele: "close-up of oil being rubbed onto the bare arm of a young enslaved woman by a market handler, preparing her for a Roman slave auction, tense atmosphere",
  s05_cartaz_pescoco: 'close-up of a crude wooden placard with illegible scratched marks (no real readable letters) hanging from a cord around a young enslaved woman\'s neck at an ancient Roman slave market stall, stone columns behind, anonymous crowd in togas blurred',
  s05_moedas: 'close-up of a thin Roman man in a fine wool tunic counting silver coins into another man\'s open hand at a slave market, transactional cold mood',
  s06_mulheres_olhar: 'several enslaved Roman kitchen women glancing sideways with knowing uneasy expressions at a newcomer, villa kitchen interior, warm firelight',
  s06_barriga_toque: "close-up of an elderly woman's hand touching the belly of a young woman in passing, dim villa kitchen corridor, warm low light",
  s09_feitor_chama: 'a stern Roman overseer gesturing for someone to follow him across a villa courtyard at dusk, commanding posture, long shadows',
  s09_homem_olhos: 'close-up of a tall strong enslaved Roman man lowering his eyes submissively, standing in a dim cabin doorway, oil lamp light',
  s09_mesma_tenda: 'wide shot of two straw sleeping mats inside a cramped humble Roman cabin, a single oil lamp between them, oppressive intimate empty space, no people visible',
  s09_columela_livro: 'an open ancient Roman scroll with dense illegible scratched ink marks (no real readable letters, just texture suggesting old handwriting) illuminated by lamp light, a stylus resting beside it, historical document close-up, parchment texture',
  s09_publio_le: 'a thin Roman man in a fine tunic reading a scroll by lamplight in a villa study, calculating thoughtful expression, shelves of scrolls in background',
  s09_estabulo: 'close-up of two horses sharing the same stable stall at night, straw and wooden beams, warm lamp light, quiet animal scene',
  s10_mulher_antes: 'a faded ghostly memory-style image of a different young enslaved woman surrounded by three small children, desaturated warm sepia tones, as if recalled from memory',
  s10_vendida: 'a one-horse cart departing a Roman villa at dusk with a solitary enslaved woman looking back one last time, somber muted colors, distant figures',
  s12_bebe_lamparina: "close-up of a newborn baby held up toward oil lamp light by a midwife's hands, soft warm glow, intimate birth moment",
  s12_contagem_dedos: "close-up of a stern woman's hand scratching simple counting notches (no readable letters or words) in a small notebook by candlelight, dim Roman villa cabin interior",
  s13_crianca_levada: 'a woman\'s arms reluctantly handing an eight-month-old baby to another caretaker woman outside a row of Roman slave cabins, bittersweet quiet expression, warm afternoon light',
  s13_publio_brinda: 'a thin Roman man in a fine tunic raising a wine cup in a toast toward enslaved people by torchlight, Saturnalia festival warm mood',
  s14_segunda_filha: 'an elderly enslaved Roman woman midwife, plain brown tunic, handing a swaddled baby girl to a tired young enslaved mother lying on a straw mat in a humble cabin, muted resigned mood, dim oil lamp light, no religious symbolism',
  s14_terceiro_morre: 'a small empty straw cradle beside a flickering oil lamp in a dim humble Roman cabin, quiet somber grief implied, no people visible',
  s16_trave_cai: 'a heavy wooden support beam collapsing mid-air in a Roman vineyard trellis, dust and splinters flying, dramatic action freeze-frame moment, harsh daylight',
  s16_mina_enxofre: 'distant laborers silhouetted against a smoking sulfur mine near a volcano, harsh yellow-grey toxic haze, grim ancient Roman mining labor scene',
  s17_feitor_busca: 'a Roman overseer walking briskly across a villa courtyard to summon the villa owner, urgent posture, late afternoon warm light',
  s17_mulheres_olhando: 'a group of enslaved Roman women standing at a distance watching a tense negotiation unfold in a villa courtyard, warm late light, onlooker tension',
  s18_magistrado_vara: 'a Roman magistrate in a toga touching a ceremonial rod to the shoulder of a kneeling woman in a columned forum, formal manumission ritual, solemn onlookers',
  s18_formula_recitada: 'a Roman magistrate reciting from a scroll held far enough that no text is readable (do not render any letters) in a columned forum, onlookers in togas standing respectfully, formal solemn daylight atmosphere',
  s18_imposto_moedas: 'close-up of coins being counted out and handed to a Roman tax official at a forum counting table, resigned tired expression, formal setting',
  s18_filhos_ficam: 'a woman looking back with grief at four children standing together outside a villa gate, somber farewell, warm fading afternoon light',
  s19_tres_paes: 'close-up of three fresh bread loaves being handed across a Roman market stall counter, warm hands exchanging goods, golden hour light',
  s19_filho_recomprar: 'historical comic illustration: a young Roman boy around seven years old, simple plain tunic, standing near an ancient market stall with amphorae and bread, looking toward his mother with a hopeful expression, stone columns background, warm late afternoon light',
  s19_calculo_preco: `close-up: ${PROTAGONISTA}, now middle-aged, in a simple ancient tunic, quiet complicated expression, behind a wooden market stall with amphorae and bread, ancient Roman marketplace columns blurred behind, golden hour light`,

  // --- Quinta ronda: cero repetición absoluta (escenas 8, 11, 15, 20 ya no comparten imagen con su vecina) ---
  s08_patio_amanhecer: 'wide shot of a Roman villa courtyard entrance at dawn, cold blue light, empty stone steps leading down into shadow, ominous quiet atmosphere',
  s08_corrente_detalhe: 'close-up of rusted iron chain links against a damp stone wall, dim underground light, foreboding texture detail',
  s11_porta_noite: 'a closed wooden cabin door at night lit by one distant torch, silent Roman villa courtyard, tense anticipation',
  s11_mulheres_silencio: 'a group of enslaved Roman women sitting together in silence at dusk, avoiding eye contact, unspoken shared burden, muted warm light',
  s15_vinhas_tarde: 'wide shot of endless Roman vineyard rows stretching to the horizon at late afternoon, golden light, isolated quiet beauty hiding harsh labor',
  s15_vinhas_trabalhadores: 'closer shot of enslaved Roman farm workers bent over harvesting grapes between vineyard rows, overseer watching from a distance, late afternoon golden light',
  s11_dia_seguinte: 'a group of enslaved Roman women working silently side by side the next morning, eyes downcast, weaving wool in a villa courtyard, muted tense atmosphere',
  s07_velha_aviso: `close-up: ${PROTAGONISTA}, young, being firmly gripped by the arm by an older enslaved Roman woman whispering a warning to her, dim villa courtyard at dawn, tense intimate moment`,
  s13_saturnais_brinde_publio: 'close-up of a thin Roman villa owner handing a wine cup directly to a young enslaved woman by torchlight, Saturnalia festival, warm intimate but tense moment',
  s20_mercado_tarde: 'wide shot of an ancient Roman marketplace street with stone columns and clay-tiled roofs, people in simple tunics at wooden market stalls, late afternoon golden light, ordinary life continuing, bittersweet quiet mood',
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
