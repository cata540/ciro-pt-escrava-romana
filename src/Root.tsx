import React from 'react';
import {Composition} from 'remotion';
import {Test30s} from './Test30s';
import {FullVideo, FULL_VIDEO_DURATION_SEC} from './FullVideo';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Test30s"
        component={Test30s}
        durationInFrames={Math.round(38.21 * 30)}
        fps={30}
        width={1280}
        height={720}
      />
      <Composition
        id="FullVideo"
        component={FullVideo}
        durationInFrames={Math.round(FULL_VIDEO_DURATION_SEC * 30)}
        fps={30}
        width={1280}
        height={720}
      />
    </>
  );
};
