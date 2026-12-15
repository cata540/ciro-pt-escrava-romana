import React from 'react';
import {useCurrentFrame} from 'remotion';

export type LabelCue = {text: string; start: number; end: number; variant?: 'normal' | 'strike' | 'highlight'; stackIndex?: number};
const FPS = 30;

// Rótulo corto que repite una frase/palabra clave exacta del guion en el momento en que se dice,
// igual que hace Ciro (confirmado con capturas reales): caja blanca redondeada, texto negro grueso
// arriba a la izquierda. "strike" tacha el rótulo (ironía/negación); "highlight" lo pinta en rojo
// (la corrección/el punto real). Pueden apilarse dos rótulos a la vez (uno tachado + uno nuevo debajo).
export const Labels: React.FC<{cues: LabelCue[]}> = ({cues}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const active = cues.filter((c) => t >= c.start && t < c.end);
  if (!active.length) return null;
  return (
    <div style={{position: 'absolute', top: 60, left: 60, display: 'flex', flexDirection: 'column', gap: 14}}>
      {active.map((cue, i) => (
        <div
          key={i}
          style={{
            background: '#ffffff', borderRadius: 10, padding: '14px 26px', width: 'fit-content',
            fontFamily: 'Arial, sans-serif', fontSize: 34, fontWeight: 900,
            color: cue.variant === 'highlight' ? '#D8263B' : '#111',
            textDecoration: cue.variant === 'strike' ? 'line-through' : 'none',
            textDecorationColor: '#D8263B', textDecorationThickness: 4,
            boxShadow: '0 4px 10px rgba(0,0,0,0.35)',
          }}
        >
          {cue.text}
        </div>
      ))}
    </div>
  );
};
