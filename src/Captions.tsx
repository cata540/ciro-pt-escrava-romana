import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';

type Word = {w: string; start: number; end: number};
type Cue = {sentenceId: number; text: string; start: number; end: number; words: Word[]};

const FPS = 30;

// Subtítulos de énfasis palabra-por-palabra (karaoke), sincronizados con las marcas de tiempo reales
// de msedge-tts. Muestra la frase completa, resalta la palabra que se está diciendo en ese fotograma.
export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const [cues, setCues] = useState<Cue[] | null>(null);
  const [handle] = useState(() => delayRender('loading captions'));

  useEffect(() => {
    fetch(staticFile('captions_test.json'))
      .then((r) => r.json())
      .then((data: Cue[]) => { setCues(data); continueRender(handle); })
      .catch(() => continueRender(handle));
  }, [handle]);

  if (!cues) return null;
  const cue = cues.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const activeIdx = cue.words.findIndex((w) => t >= w.start && t < w.end);

  return (
    <div
      style={{
        position: 'absolute', left: 0, right: 0, bottom: 70, display: 'flex',
        justifyContent: 'center', padding: '0 60px',
      }}
    >
      <div
        style={{
          background: 'rgba(0,0,0,0.55)', borderRadius: 14, padding: '14px 28px',
          fontFamily: 'Arial, sans-serif', fontSize: 38, fontWeight: 800,
          textAlign: 'center', lineHeight: 1.3, maxWidth: '85%',
          textShadow: '0 2px 6px rgba(0,0,0,0.6)',
        }}
      >
        {cue.words.map((w, i) => (
          <span key={i} style={{color: i === activeIdx ? '#FFD34D' : '#FFFFFF', marginRight: 10}}>
            {w.w}
          </span>
        ))}
      </div>
    </div>
  );
};
