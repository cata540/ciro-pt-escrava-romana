import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {KenBurns} from './KenBurns';
import {Labels} from './Label';
import {SubscribeOverlay} from './SubscribeOverlay';
import shotPlan from '../data/shot_plan.json';

const FPS = 30;

type Shot =
  | {kind: 'img'; img: string; durSec: number; focus: 'center' | 'top' | 'bottom' | 'left' | 'right'; zoomFrom: number; zoomTo: number}
  | {kind: 'video'; src: string; durSec: number; playbackRate: number};

const SHOTS = shotPlan.shots as Shot[];
import type {LabelCue} from './Label';
const LABEL_CUES = shotPlan.labels as LabelCue[];
const SUBSCRIBE_CUES = shotPlan.subscribeCues as {start: number; end: number}[];

export const FullVideo: React.FC = () => {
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
      <Audio src={staticFile('audio/mezcla_final.m4a')} />
      <Labels cues={LABEL_CUES} />
      <SubscribeOverlay cues={SUBSCRIBE_CUES} />
    </AbsoluteFill>
  );
};

export const FULL_VIDEO_DURATION_SEC = shotPlan.totalDur as number;
