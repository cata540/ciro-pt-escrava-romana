import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {KenBurns} from './KenBurns';
import {Labels} from './Label';
import {SubscribeOverlay} from './SubscribeOverlay';

// Prueba (voz pt-BR-AntonioNeural más grave y lenta: rate -12%, pitch -9Hz + música de fondo).
// Cortes MÁS CORTOS (2-3.5s) confirmados viendo el vídeo real de Ciro en directo (corta cada 1.5-3s en
// los tramos narrativos). El plano del mensajero ya NO es imagen fija: es vídeo generado (fal.ai
// PixVerse, imagen-a-vídeo), igual que el capataz andando real de Ciro (min 8:10, comprobado en directo).
type Shot =
  | {kind: 'img'; img: string; durSec: number; focus: 'center' | 'top' | 'bottom' | 'left' | 'right'; zoomFrom?: number; zoomTo?: number}
  | {kind: 'video'; src: string; durSec: number; playbackRate?: number};

const SHOTS: Shot[] = [
  {kind: 'img', img: 's01_fazenda', durSec: 2.9, focus: 'center', zoomFrom: 1.0, zoomTo: 1.06},
  {kind: 'img', img: 's01_fazenda', durSec: 2.23, focus: 'bottom', zoomFrom: 1.15, zoomTo: 1.26},
  {kind: 'img', img: 's01_parto', durSec: 3.4, focus: 'center', zoomFrom: 1.0, zoomTo: 1.06},
  {kind: 'img', img: 's01_parto', durSec: 3.111, focus: 'top', zoomFrom: 1.18, zoomTo: 1.3},
  {kind: 'img', img: 's01_limpieza', durSec: 2.4, focus: 'center', zoomFrom: 1.0, zoomTo: 1.07},
  {kind: 'img', img: 's01_limpieza', durSec: 2.068, focus: 'bottom', zoomFrom: 1.2, zoomTo: 1.3},
  {kind: 'video', src: 'video/s01_aviso.mp4', durSec: 7.277, playbackRate: 5 / 7.277},
  {kind: 'img', img: 's02_bezerro', durSec: 2.9, focus: 'center', zoomFrom: 1.0, zoomTo: 1.05},
  {kind: 'img', img: 's02_bezerro', durSec: 2.9, focus: 'right', zoomFrom: 1.1, zoomTo: 1.2},
  {kind: 'img', img: 's02_bezerro', durSec: 2.449, focus: 'left', zoomFrom: 1.25, zoomTo: 1.35},
  {kind: 'img', img: 's02_registro', durSec: 3.4, focus: 'center', zoomFrom: 1.0, zoomTo: 1.06},
  {kind: 'img', img: 's02_registro', durSec: 3.176, focus: 'right', zoomFrom: 1.2, zoomTo: 1.32},
];

const LABEL_CUES = [
  {text: 'a fazenda', start: 0.3, end: 3.0},
  {text: 'o feitor', start: 18.0, end: 19.6},
  {text: 'uma boa notícia', start: 20.4, end: 22.0, variant: 'strike' as const},
  {text: 'o registro', start: 22.7, end: 24.4, variant: 'highlight' as const},
  {text: 'o livro de contas', start: 33.0, end: 36.5},
];

// Demo del botón de suscripción (en el vídeo final aparecerá en los 3 CTAs reales del guion).
const SUBSCRIBE_CUES = [{start: 35.0, end: 38.2}];

const FPS = 30;

export const Test30s: React.FC = () => {
  let startFrame = 0;
  return (
    <AbsoluteFill style={{backgroundColor: '#1a120a'}}>
      {SHOTS.map((s, i) => {
        const durationInFrames = Math.round(s.durSec * FPS);
        const from = startFrame;
        startFrame += durationInFrames;
        return (
          <Sequence key={i} from={from} durationInFrames={durationInFrames}>
            {s.kind === 'video' ? (
              <OffthreadVideo src={staticFile(s.src)} playbackRate={s.playbackRate ?? 1} style={{width: '100%', height: '100%', objectFit: 'cover', position: 'absolute'}} />
            ) : (
              <KenBurns src={staticFile(`img/${s.img}.jpg`)} durationInFrames={durationInFrames} index={i} focus={s.focus} zoomFrom={s.zoomFrom} zoomTo={s.zoomTo} />
            )}
          </Sequence>
        );
      })}
      <Audio src={staticFile('voice/mix_test30s.wav')} />
      <Labels cues={LABEL_CUES} />
      <SubscribeOverlay cues={SUBSCRIBE_CUES} />
    </AbsoluteFill>
  );
};
