import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';

export const alt = 'Intel IoT Club — Amrita Vishwa Vidyapeetham, Coimbatore';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#070a12',
          backgroundImage:
            'linear-gradient(to right, rgba(255, 255, 255, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.035) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          color: '#ffffff',
          fontFamily: 'sans-serif',
          padding: '72px 84px',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* Hardware Corner Brackets */}
        <div style={{ position: 'absolute', top: '24px', left: '24px', width: '20px', height: '20px', borderTop: '2px solid #0071C5', borderLeft: '2px solid #0071C5' }} />
        <div style={{ position: 'absolute', top: '24px', right: '24px', width: '20px', height: '20px', borderTop: '2px solid #0071C5', borderRight: '2px solid #0071C5' }} />
        <div style={{ position: 'absolute', bottom: '24px', left: '24px', width: '20px', height: '20px', borderBottom: '2px solid #0071C5', borderLeft: '2px solid #0071C5' }} />
        <div style={{ position: 'absolute', bottom: '24px', right: '24px', width: '20px', height: '20px', borderBottom: '2px solid #0071C5', borderRight: '2px solid #0071C5' }} />

        {/* Top Header Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <span
            style={{
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#94a3b8',
            }}
          >
            Amrita Vishwa Vidyapeetham • Coimbatore
          </span>

          {/* Motto Pill Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              border: '1px solid #1e293b',
              backgroundColor: 'rgba(15, 23, 42, 0.6)',
              padding: '6px 14px',
              borderRadius: '9999px',
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: '#94a3b8',
                letterSpacing: '0.08em',
                fontFamily: 'monospace',
              }}
            >
              INNOVATE • CONNECT • BUILD
            </span>
          </div>
        </div>

        {/* Center Identity Section */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            maxWidth: '960px',
          }}
        >
          {/* Brand Split Title */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '18px',
              fontSize: 88,
              fontWeight: 900,
              letterSpacing: '-0.035em',
              lineHeight: 1.0,
            }}
          >
            <span style={{ color: '#00C7FD' }}>Intel</span>
            <span style={{ color: '#f8fafc' }}>IoT Club</span>
          </div>

          <div
            style={{
              fontSize: 27,
              lineHeight: 1.45,
              color: '#cbd5e1',
              fontWeight: 400,
              maxWidth: '860px',
            }}
          >
            An engineering club working at the edge of AI and physical systems.
          </div>
        </div>

        {/* Bottom Bar: Production URL */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            paddingTop: '24px',
            width: '100%',
          }}
        >
          <span
            style={{
              fontSize: 18,
              color: '#38bdf8',
              fontWeight: 600,
              fontFamily: 'monospace',
              letterSpacing: '0.02em',
            }}
          >
            intel-iot-club.vercel.app
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}