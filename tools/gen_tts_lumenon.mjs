// Genera voz en lote con Lumenon (API real, no navegador) para el guion completo.
// Voz: Juliano Magalhães - Clear and Deep (pt-BR, narrador de historia), confirmada por el usuario 15-dic.
// Lanza varias tareas en paralelo (la cuenta permite hasta 20 tareas sin terminar a la vez).
// Uso: node tools/gen_tts_lumenon.mjs <carpeta_guion>   (lee guion/s_0001.txt, s_0002.txt, ... una frase por archivo)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const API_KEY = process.env.LUMENON_API_KEY || fs.readFileSync(path.join(ROOT, '.env'), 'utf8').match(/LUMENON_API_KEY=(.+)/)?.[1]?.trim();
if (!API_KEY) throw new Error('falta LUMENON_API_KEY en .env');

const VOICE_ID = 'wHnxjlY53t8X9Oi14Awz'; // Juliano Magalhães - Clear and Deep
const MODEL_ID = 'turbo_v2_5'; // modelo verificado para pt-BR en esta voz
const SPEED = 1.0; // el ritmo final se ajusta después con atempo (ver post_process_voice.mjs)
const CONCURRENCY = 4; // bajado de 12: la API devuelve "maximum number of tasks" con mas concurrencia

const [, , scriptDir] = process.argv;
if (!scriptDir) throw new Error('uso: gen_tts_lumenon.mjs <carpeta con s_0001.txt, s_0002.txt, ...>');

const OUT_DIR = path.join(ROOT, 'data', 'voice_raw');
fs.mkdirSync(OUT_DIR, {recursive: true});

async function createTask(text) {
  const res = await fetch('https://lumenon.ai/api/v1/labs/task', {
    method: 'POST',
    headers: {Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json; charset=utf-8'},
    body: JSON.stringify({input: text, voice_id: VOICE_ID, model_id: MODEL_ID, speed: SPEED, stability: 0.6, similarity: 0.75}),
  });
  if (!res.ok) throw new Error(`createTask ${res.status}: ${await res.text()}`);
  const {task_id} = await res.json();
  return task_id;
}

async function pollTask(taskId) {
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const res = await fetch(`https://lumenon.ai/api/v1/labs/task/${taskId}`, {headers: {Authorization: `Bearer ${API_KEY}`}});
    const task = await res.json();
    if (task.status === 'completed') return task.result;
    if (task.status === 'failed') throw new Error('tarea fallida: ' + JSON.stringify(task));
  }
  throw new Error('timeout esperando la tarea ' + taskId);
}

async function genOne(name, text) {
  const outPath = path.join(OUT_DIR, name + '.mp3');
  if (fs.existsSync(outPath)) { console.log('ya existe', name); return; }
  const taskId = await createTask(text);
  const resultUrl = await pollTask(taskId);
  const buf = Buffer.from(await (await fetch(resultUrl)).arrayBuffer());
  fs.writeFileSync(outPath, buf);
  console.log('ok', name, (buf.length / 1024).toFixed(0) + 'KB');
}

async function main() {
  const files = fs.readdirSync(scriptDir).filter((f) => f.endsWith('.txt')).sort();
  console.log(`${files.length} frases a generar, concurrencia ${CONCURRENCY}`);
  let idx = 0;
  async function worker() {
    while (idx < files.length) {
      const f = files[idx++];
      const name = f.replace(/\.txt$/, '');
      const text = fs.readFileSync(path.join(scriptDir, f), 'utf8').trim();
      if (!text) continue;
      try {
        await genOne(name, text);
      } catch (e) {
        console.error('FALLO', name, e.message);
      }
    }
  }
  await Promise.all(Array.from({length: CONCURRENCY}, worker));
  console.log('listo');
}
main().catch((e) => { console.error(e.message); process.exit(1); });
