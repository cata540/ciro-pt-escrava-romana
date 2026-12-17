import React from 'react';
import {useCurrentFrame} from 'remotion';

const FPS = 30;

// Tarjeta de suscripción real de Ciro (confirmada con fotogramas reales del CTA, minuto 6:05):
// avatar circular + nombre del canal en negrita + @usuario en gris + botón rojo "INSCREVA-SE" + campana.
// Aparece exactamente durante los 3 CTA reales del guion.
export const SubscribeOverlay: React.FC<{cues: {start: number; end: number}[]}> = ({cues}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const active = cues.some((c) => t >= c.start && t < c.end);
  if (!active) return null;
  return (
    {/* 17-dic: el usuario pidio arriba, no abajo. top:130 para no chocar con los bocadillos (top:18/60). */}
    <div style={{position: 'absolute', left: 40, top: 130}}>
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(15,15,15,0.72)',
          borderRadius: 40, padding: '8px 14px 8px 8px', fontFamily: 'Arial, sans-serif',
        }}
      >
        <div
          style={{
            width: 48, height: 48, borderRadius: '50%', background: '#C0392B',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 900, fontSize: 22,
          }}
        >
          E
        </div>
        <div style={{display: 'flex', flexDirection: 'column', marginRight: 6}}>
          <span style={{color: '#fff', fontWeight: 800, fontSize: 17, lineHeight: 1.1}}>Escrava na Roma</span>
          <span style={{color: '#bbb', fontSize: 13, lineHeight: 1.1}}>@EscravaNaRoma</span>
        </div>
        <div style={{background: '#E8314C', color: '#fff', fontWeight: 800, fontSize: 16, padding: '8px 18px', borderRadius: 20}}>
          INSCREVA-SE
        </div>
        <div style={{fontSize: 20}}>🔔</div>
      </div>
    </div>
  );
};
