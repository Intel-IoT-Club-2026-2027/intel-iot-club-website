import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';

export const alt = 'Intel IoT Club — Amrita Vishwa Vidyapeetham, Coimbatore';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const TOKENS = {
  bg: '#0E1117',
  surface: '#161B24',
  border: '#222C3C',
  ink: '#F0EDE6',
  muted: '#8A96A8',
  accent: '#4A9EBF',
};

export default async function Image() {
  // Load official project fonts from static TTF buffers
  const [dmSerifData, dmSansData] = await Promise.all([
    fetch(
      'https://cdn.jsdelivr.net/fontsource/fonts/dm-serif-display@latest/latin-400-normal.ttf'
    ).then((res) => {
      if (!res.ok) throw new Error('Failed to fetch DM Serif Display font');
      return res.arrayBuffer();
    }),
    fetch(
      'https://cdn.jsdelivr.net/fontsource/fonts/dm-sans@latest/latin-400-normal.ttf'
    ).then((res) => {
      if (!res.ok) throw new Error('Failed to fetch DM Sans font');
      return res.arrayBuffer();
    }),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: TOKENS.bg,
          color: TOKENS.ink,
          fontFamily: 'DM Sans',
          padding: '80px',
          boxSizing: 'border-box',
        }}
      >
        {/* Top Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `1px solid ${TOKENS.border}`,
            paddingBottom: '24px',
            width: '100%',
          }}
        >
          <span
            style={{
              fontFamily: 'DM Sans',
              fontSize: 20,
              fontWeight: 400,
              color: TOKENS.muted,
            }}
          >
            Amrita Vishwa Vidyapeetham, Coimbatore
          </span>

          <span
            style={{
              fontFamily: 'DM Sans',
              fontSize: 16,
              color: TOKENS.muted,
            }}
          >
            Student community
          </span>
        </div>

        {/* Center Main Identity */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            maxWidth: '960px',
          }}
        >
          <div
            style={{
              fontFamily: 'DM Serif Display',
              fontSize: 88,
              lineHeight: 1.05,
              color: TOKENS.ink,
              fontWeight: 400,
            }}
          >
            Intel IoT Club
          </div>
          <div
            style={{
              fontFamily: 'DM Sans',
              fontSize: 24,
              lineHeight: 1.6,
              color: TOKENS.muted,
              maxWidth: '820px',
            }}
          >
            An engineering club working at the edge of physical computing, embedded systems, and machine intelligence.
          </div>
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: `1px solid ${TOKENS.border}`,
            paddingTop: '24px',
            width: '100%',
          }}
        >
          <span
            style={{
              fontFamily: 'DM Sans',
              fontSize: 18,
              color: TOKENS.accent,
            }}
          >
            intel-iot-club.vercel.app
          </span>

          <span
            style={{
              fontFamily: 'DM Sans',
              fontSize: 15,
              color: TOKENS.muted,
            }}
          >
            Not affiliated with Intel Corporation
          </span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: 'DM Serif Display',
          data: dmSerifData,
          style: 'normal',
          weight: 400,
        },
        {
          name: 'DM Sans',
          data: dmSansData,
          style: 'normal',
          weight: 400,
        },
      ],
    }
  );
}