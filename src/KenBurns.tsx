import React from 'react';
import {Img, interpolate, useCurrentFrame} from 'remotion';

type Focus = 'center' | 'top' | 'bottom' | 'left' | 'right';

// Paneo/zoom suave tipo Ken Burns: alterna dirección por índice. `focus` + `zoomFrom/zoomTo` permiten
// re-encuadrar la MISMA imagen (plano general -> primer plano de un detalle) como si fuera otra cámara,
// para no dejar una escena "parada" muchos segundos (regla: reencuadrar varias veces dentro de la escena).
export const KenBurns: React.FC<{
  src: string; durationInFrames: number; index: number; focus?: Focus; zoomFrom?: number; zoomTo?: number;
}> = ({src, durationInFrames, index, focus = 'center', zoomFrom = 1.0, zoomTo = 1.12}) => {
  const frame = useCurrentFrame();
  const t = frame / Math.max(1, durationInFrames);
  const dir = index % 4;
  const scale = interpolate(t, [0, 1], [zoomFrom, zoomTo]);
  const panX = dir === 0 ? interpolate(t, [0, 1], [0, -3]) : dir === 1 ? interpolate(t, [0, 1], [0, 3]) : 0;
  const panY = dir === 2 ? interpolate(t, [0, 1], [0, -2]) : dir === 3 ? interpolate(t, [0, 1], [0, 2]) : 0;
  const objectPosition = {center: '50% 50%', top: '50% 20%', bottom: '50% 80%', left: '20% 50%', right: '80% 50%'}[focus];
  return (
    <div style={{width: '100%', height: '100%', overflow: 'hidden', position: 'absolute'}}>
      <Img
        src={src}
        style={{
          width: '100%', height: '100%', objectFit: 'cover', objectPosition,
          transform: `scale(${scale}) translate(${panX}%, ${panY}%)`,
          transformOrigin: 'center center',
        }}
      />
    </div>
  );
};
