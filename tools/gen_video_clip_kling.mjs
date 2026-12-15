// Imagen-a-vídeo con Kling 2.5 Turbo Pro (mejor física que PixVerse, ~$0.35/5s) para el plano del mensajero,
// que con PixVerse se veía "moonwalk" (piernas hacia atrás) pese a corregir el prompt.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW = path.join(ROOT, 'assets', 'img', 'raw');
const OUT_DIR = path.join(ROOT, 'assets', 'video');
fs.mkdirSync(OUT_DIR, {recursive: true});

const FAL_KEY = process.env.FAL_KEY || fs.readFileSync(path.join(ROOT, '.env'), 'utf8').match(/FAL_KEY=(.+)/)?.[1]?.trim();
const [, , name, prompt] = process.argv;
const imgPath = path.join(RAW, name + '.jpg');
const b64 = fs.readFileSync(imgPath).toString('base64');
const dataUrl = `data:image/jpeg;base64,${b64}`;

async function main() {
  const submit = await fetch('https://queue.fal.run/fal-ai/kling-video/v2.5-turbo/pro/image-to-video', {
    method: 'POST',
    headers: {Authorization: `Key ${FAL_KEY}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({prompt, image_url: dataUrl, duration: '5', negative_prompt: 'walking backward, moonwalk, reverse motion, blur, distort, low quality', cfg_scale: 0.5}),
  });
  if (!submit.ok) throw new Error(`submit ${submit.status}: ${await submit.text()}`);
  const {status_url, response_url} = await submit.json();
  let done = false;
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 4000));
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
  const videoUrl = rj.video?.url;
  if (!videoUrl) throw new Error('sin video.url: ' + JSON.stringify(rj));
  const vbuf = Buffer.from(await (await fetch(videoUrl)).arrayBuffer());
  const outPath = path.join(OUT_DIR, name + '_kling.mp4');
  fs.writeFileSync(outPath, vbuf);
  console.log('guardado', outPath, (vbuf.length / 1024).toFixed(0) + 'KB');
}
main().catch((e) => { console.error(e.message); process.exit(1); });
