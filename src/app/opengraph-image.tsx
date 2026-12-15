import { ImageResponse } from 'next/og';

// Link-preview card (WhatsApp, iMessage, Facebook, X, LinkedIn, Slack…) in the X7 HUB design.
export const runtime = 'edge';
export const alt = 'X7 Music Group — X7 HUB';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#F4F6FB', fontFamily: 'sans-serif' }}>
        {/* Navy rail, like the X7 HUB sidebar */}
        <div
          style={{
            width: 360,
            height: '100%',
            background: '#0D1321',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 56px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', fontSize: 96, fontWeight: 800, letterSpacing: -2 }}>
            <span style={{ color: '#fff' }}>X7</span>
            <span style={{ color: '#3B82F6', marginLeft: 12 }}>HUB</span>
          </div>
          <div style={{ color: '#CBD5E1', fontSize: 24, letterSpacing: 6, marginTop: 10 }}>X7 MUSIC GROUP</div>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 72px' }}>
          <div
            style={{
              display: 'flex',
              alignSelf: 'flex-start',
              background: '#E8F0FE',
              color: '#1D63ED',
              fontSize: 26,
              padding: '10px 22px',
              borderRadius: 14,
              marginBottom: 34,
            }}
          >
            Plataforma de operaciones musicales
          </div>
          <div style={{ display: 'flex', color: '#0F172A', fontSize: 58, fontWeight: 800, lineHeight: 1.15, letterSpacing: -1 }}>
            Música cristiana, publishing y booking de artistas
          </div>
          <div style={{ display: 'flex', color: '#64748B', fontSize: 28, marginTop: 26 }}>
            Sello · Consultoría · Publishing · Booking
          </div>
        </div>
      </div>
    ),
    size
  );
}
