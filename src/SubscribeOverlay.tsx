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
  // 17-dic: con top:130/left:40 tapaba la cara en planos foco 'left'/'top' (fotograma real t=62s).
  // Movido a arriba-derecha, pero en primeros planos muy cerrados seguia rozando pelo/cabeza (fotograma
  // real t=550s/1060s) — reducido el tamaño a la mitad (sin @usuario, iconos/fuente mas chicos) para
  // que ocupe mucho menos esquina y el roce, cuando lo hay, sea minimo.
  return (
    <div style={{position: 'absolute', right: 24, top: 24}}>
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(15,15,15,0.72)',
          borderRadius: 28, padding: '5px 10px 5px 5px', fontFamily: 'Arial, sans-serif',
        }}
      >
        <div
          style={{
            width: 28, height: 28, borderRadius: '50%', background: '#C0392B',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 900, fontSize: 14,
          }}
        >
          E
        </div>
        <div style={{background: '#E8314C', color: '#fff', fontWeight: 800, fontSize: 12, padding: '5px 11px', borderRadius: 14}}>
          INSCREVA-SE
        </div>
        <div style={{fontSize: 13}}>🔔</div>
      </div>
    </div>
  );
};
