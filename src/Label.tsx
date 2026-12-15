import React from 'react';
import {useCurrentFrame, spring, useVideoConfig} from 'remotion';

export type LabelPos = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-center';
export type LabelCue = {text: string; start: number; end: number; variant?: 'normal' | 'strike' | 'highlight'; pos?: LabelPos};
const FPS = 30;

const POS_STYLE: Record<LabelPos, React.CSSProperties> = {
  'top-left': {top: 60, left: 60},
  'top-right': {top: 60, right: 60, alignItems: 'flex-end'},
  'bottom-left': {bottom: 70, left: 60},
  'bottom-right': {bottom: 70, right: 60, alignItems: 'flex-end'},
  'top-center': {top: 60, left: '50%', transform: 'translateX(-50%)', alignItems: 'center'},
};

// Rótulo corto que repite un dato concreto del guion (edad, lugar, nombre, cifra) en el momento en que se dice,
// igual que hace Ciro (confirmado con capturas reales): caja blanca redondeada, texto negro grueso.
// La posición varía por rótulo (no siempre arriba-izquierda), como en el canal real.
// "strike" tacha el rótulo (ironía/negación); "highlight" lo pinta en rojo (la corrección/el punto real).
// cada rótulo entra con un pequeño "pop" (escala+opacidad con muelle) y sale con un fade rápido,
// en vez de aparecer/desaparecer de golpe.
const LabelBox: React.FC<{cue: LabelCue}> = ({cue}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / FPS;
  const framesIntoCue = (t - cue.start) * fps;
  const framesBeforeEnd = (cue.end - t) * fps;
  const enter = spring({frame: framesIntoCue, fps, config: {damping: 12, stiffness: 180, mass: 0.5}});
  const exitFade = framesBeforeEnd < 6 ? Math.max(0, framesBeforeEnd / 6) : 1;
  const scale = 0.7 + 0.3 * enter;
  const opacity = Math.min(enter, 1) * exitFade;
  return (
    <div
      style={{
        background: '#ffffff', borderRadius: 10, padding: '14px 26px', width: 'fit-content',
        fontFamily: 'Arial, sans-serif', fontSize: 34, fontWeight: 900,
        color: cue.variant === 'highlight' ? '#D8263B' : '#111',
        textDecoration: cue.variant === 'strike' ? 'line-through' : 'none',
        textDecorationColor: '#D8263B', textDecorationThickness: 4,
        boxShadow: '0 4px 10px rgba(0,0,0,0.35)',
        transform: `scale(${scale})`,
        opacity,
      }}
    >
      {cue.text}
    </div>
  );
};

export const Labels: React.FC<{cues: LabelCue[]}> = ({cues}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const active = cues.filter((c) => t >= c.start - 0.001 && t < c.end);
  if (!active.length) return null;
  const byPos: Record<string, typeof active> = {};
  for (const cue of active) {
    const p = cue.pos || 'top-left';
    (byPos[p] ||= []).push(cue);
  }
  return (
    <>
      {Object.entries(byPos).map(([pos, group]) => (
        <div key={pos} style={{position: 'absolute', display: 'flex', flexDirection: 'column', gap: 14, ...POS_STYLE[pos as LabelPos]}}>
          {group.map((cue, i) => (
            <LabelBox key={i} cue={cue} />
          ))}
        </div>
      ))}
    </>
  );
};
