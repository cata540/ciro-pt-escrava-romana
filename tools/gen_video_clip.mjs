// Imagen-a-vídeo con fal.ai PixVerse V6 (~$0.005/s) para los planos de ACCIÓN (correr, andar), igual que
// hace Ciro en algunos planos (confirmado viendo su vídeo en directo: el capataz anda de verdad, min 8:10).
// Uso: node tools/gen_video_clip.mjs <nombre_sin_ext> "<prompt de movimiento>" [duracionSeg]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW = path.join(ROOT, 'assets', 'img', 'raw');
const OUT_DIR = path.join(ROOT, 'assets', 'video');
fs.mkdirSync(OUT_DIR, {recursive: true});

const FAL_KEY = process.env.FAL_KEY || fs.readFileSync(path.join(ROOT, '.env'), 'utf8').match(/FAL_KEY=(.+)/)?.[1]?.trim();
if (!FAL_KEY) throw new Error('falta FAL_KEY');

const [, , name, prompt, durArg] = process.argv;
if (!name || !prompt) throw new Error('uso: gen_video_clip.mjs <nombre> "<prompt>" [duracion]');
const duration = Number(durArg || 5);

const imgPath = path.join(RAW, name + '.jpg');
const b64 = fs.readFileSync(imgPath).toString('base64');
const dataUrl = `data:image/jpeg;base64,${b64}`;

async function main() {
  const submit = await fetch('https://queue.fal.run/fal-ai/pixverse/v6/image-to-video', {
    method: 'POST',
    headers: {Authorization: `Key ${FAL_KEY}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({prompt, image_url: dataUrl, duration, resolution: '720p'}),
  });
  if (!submit.ok) throw new Error(`submit ${submit.status}: ${await submit.text()}`);
  const {request_id, status_url, response_url} = await submit.json();
  console.log('request_id', request_id);

  let result = null;
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    const st = await fetch(status_url, {headers: {Authorization: `Key ${FAL_KEY}`}});
    const sj = await st.json();
    process.stdout.write(`\r  estado: ${sj.status}        `);
    if (sj.status === 'COMPLETED') { result = true; break; }
    if (sj.status === 'FAILED' || sj.status === 'ERROR') throw new Error('generación fallida: ' + JSON.stringify(sj));
  }
  console.log();
  if (!result) throw new Error('timeout esperando el vídeo');

  const res = await fetch(response_url, {headers: {Authorization: `Key ${FAL_KEY}`}});
  const rj = await res.json();
  const videoUrl = rj.video?.url;
  if (!videoUrl) throw new Error('sin video.url en la respuesta: ' + JSON.stringify(rj));

  const vbuf = Buffer.from(await (await fetch(videoUrl)).arrayBuffer());
  const outPath = path.join(OUT_DIR, name + '.mp4');
  fs.writeFileSync(outPath, vbuf);
  console.log('guardado', outPath, (vbuf.length / 1024).toFixed(0) + 'KB');
}
main().catch((e) => { console.error(e.message); process.exit(1); });
