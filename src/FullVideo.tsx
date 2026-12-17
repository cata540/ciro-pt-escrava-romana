import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {KenBurns} from './KenBurns';
import {Labels} from './Label';
import {SubscribeOverlay} from './SubscribeOverlay';
import shotPlan from '../data/shot_plan.json';

const FPS = 30;

type Shot =
  | {kind: 'img'; img: string; durSec: number; focus: 'center' | 'top' | 'bottom' | 'left' | 'right'; zoomFrom: number; zoomTo: number; startAt: number}
  | {kind: 'video'; src: string; durSec: number; playbackRate: number; startAt: number};

const SHOTS = shotPlan.shots as Shot[];
import type {LabelCue} from './Label';
const LABEL_CUES = shotPlan.labels as LabelCue[];
const SUBSCRIBE_CUES = shotPlan.subscribeCues as {start: number; end: number}[];

export const FullVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#1a120a'}}>
      {SHOTS.map((s, i) => {
        // Cada plano se ancla a su timestamp REAL de narracion (s.startAt), no a una
        // suma acumulada de duraciones redondeadas: eso desincroniza imagen y voz mas
        // y mas segun avanza el video (comprobado 17-dic: ~109s de desfase al final).
        const from = Math.round(s.startAt * FPS);
        const nextStart = i + 1 < SHOTS.length ? SHOTS[i + 1].startAt : shotPlan.totalDur;
        const durationInFrames = Math.max(1, Math.round(nextStart * FPS) - from);
        return (
          <Sequence key={i} from={from} durationInFrames={durationInFrames}>
            {s.kind === 'video' ? (
              <OffthreadVideo src={staticFile(s.src)} playbackRate={s.playbackRate ?? 1} style={{width: '100%', height: '100%', objectFit: 'cover', position: 'absolute'}} />
            ) : (
              <KenBurns src={staticFile(`img/${s.img}.jpg`)} durationInFrames={durationInFrames} index={i} focus={s.focus} zoomFrom={s.zoomFrom} zoomTo={s.zoomTo} flip={s.flip} />
            )}
          </Sequence>
        );
      })}
      <Audio src={staticFile('audio/mezcla_final.m4a')} />
      <Labels cues={LABEL_CUES} />
      <SubscribeOverlay cues={SUBSCRIBE_CUES} />
    </AbsoluteFill>
  );
};

export const FULL_VIDEO_DURATION_SEC = shotPlan.totalDur as number;
