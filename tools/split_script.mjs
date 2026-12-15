// Trocea data/guion_completo.txt en frases por escena, listas para TTS y para asignar planos.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'data', 'guion_completo.txt'), 'utf8');

const OUT_DIR = path.join(ROOT, 'data', 'guion_frases');
fs.mkdirSync(OUT_DIR, {recursive: true});

// separa por marcadores [CENA N — ...]
const parts = raw.split(/\[CENA (\d+)\s*—\s*([^\]]*)\]/g).slice(raw.indexOf('[CENA') > -1 ? 0 : raw.length);
// parts: ["", "1", "titulo1", "texto1", "2", "titulo2", "texto2", ...] tras el split con grupos capturados
const scenes = [];
for (let i = 1; i < parts.length; i += 3) {
  const num = parts[i];
  const title = parts[i + 1]?.trim();
  const body = parts[i + 2] || '';
  scenes.push({num: Number(num), title, body});
}

const sentenceSplit = (text) =>
  text
    .replace(/\(.*?\)/g, '') // quita notas entre paréntesis (ej. notas de versión del CTA)
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .flatMap((p) => p.match(/[^.!?]+[.!?]+(?:["”]?)/g) || [p])
    .map((s) => s.trim())
    .filter(Boolean);

let counter = 1;
const index = [];
for (const scene of scenes) {
  const sentences = sentenceSplit(scene.body);
  for (const s of sentences) {
    const name = `s_${String(counter).padStart(4, '0')}`;
    fs.writeFileSync(path.join(OUT_DIR, name + '.txt'), s, 'utf8');
    index.push({name, scene: scene.num, scene_title: scene.title, text: s});
    counter++;
  }
}
fs.writeFileSync(path.join(ROOT, 'data', 'guion_index.json'), JSON.stringify(index, null, 2), 'utf8');
console.log(`${scenes.length} escenas -> ${index.length} frases en ${OUT_DIR}`);
