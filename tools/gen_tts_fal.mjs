// TTS alternativa (ElevenLabs vía fal.ai) para comparar con msedge-tts, que al usuario no le convence.
// Uso: node tools/gen_tts_fal.mjs <nombre_salida> "<texto>" <voice> [speed]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT, 'data', 'voice_test_alt');
fs.mkdirSync(OUT_DIR, {recursive: true});

const FAL_KEY = process.env.FAL_KEY || fs.readFileSync(path.join(ROOT, '.env'), 'utf8').match(/FAL_KEY=(.+)/)?.[1]?.trim();
if (!FAL_KEY) throw new Error('falta FAL_KEY');

const [, , name, text, voice = 'Antoni', speedArg] = process.argv;
if (!name || !text) throw new Error('uso: gen_tts_fal.mjs <nombre> "<texto>" [voice] [speed]');
const speed = Number(speedArg || 0.92);

async function main() {
  const submit = await fetch('https://queue.fal.run/fal-ai/elevenlabs/tts/multilingual-v2', {
    method: 'POST',
    headers: {Authorization: `Key ${FAL_KEY}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({text, voice, language_code: 'pt', speed, stability: 0.55, similarity_boost: 0.8}),
  });
  if (!submit.ok) throw new Error(`submit ${submit.status}: ${await submit.text()}`);
  const {status_url, response_url} = await submit.json();

  let done = false;
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const st = await fetch(status_url, {headers: {Authorization: `Key ${FAL_KEY}`}});
    const sj = await st.json();
    process.stdout.write(`\r  estado: ${sj.status}        `);
    if (sj.status === 'COMPLETED') { done = true; break; }
    if (sj.status === 'FAILED' || sj.status === 'ERROR') throw new Error('fallo: ' + JSON.stringify(sj));
  }
  console.log();
  if (!done) throw new Error('timeout');

  const res = await fetch(response_url, {headers: {Authorization: `Key ${FAL_KEY}`}});
  const rj = await res.json();
  const audioUrl = rj.audio?.url;
  if (!audioUrl) throw new Error('sin audio.url: ' + JSON.stringify(rj));
  const buf = Buffer.from(await (await fetch(audioUrl)).arrayBuffer());
  const outPath = path.join(OUT_DIR, `${name}_${voice}.mp3`);
  fs.writeFileSync(outPath, buf);
  console.log('guardado', outPath, (buf.length / 1024).toFixed(0) + 'KB');
}
main().catch((e) => { console.error(e.message); process.exit(1); });
