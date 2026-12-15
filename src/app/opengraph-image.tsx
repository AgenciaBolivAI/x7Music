import { ImageResponse } from 'next/og';

// Link-preview card (WhatsApp, iMessage, Facebook, X, LinkedIn, Slack…).
export const runtime = 'edge';
export const alt = 'X7 Music Group — X7 HUB';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: 'linear-gradient(135deg, #0A0A0A 0%, #1a0505 55%, #0A0A0A 100%)',
          color: '#fff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <div
            style={{
              width: 120,
              height: 120,
              borderRadius: 26,
              background: '#C0392B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 62,
              fontWeight: 800,
              fontStyle: 'italic',
            }}
          >
            X7
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 64, fontWeight: 800, letterSpacing: -1 }}>X7 Music Group</div>
            <div style={{ fontSize: 28, color: '#cbd5e1', letterSpacing: 6, marginTop: 4 }}>LABEL · PUBLISHING · CONSULTING</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', fontSize: 46, fontWeight: 700, lineHeight: 1.2, maxWidth: 980 }}>
            Música cristiana, publishing y booking de artistas
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', fontSize: 30, fontWeight: 800, fontStyle: 'italic' }}>
              <span>X7</span>
              <span style={{ color: '#3B82F6', marginLeft: 6, fontStyle: 'normal' }}>HUB</span>
            </div>
            <div style={{ fontSize: 26, color: '#94a3b8' }}>Plataforma de operaciones musicales</div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
