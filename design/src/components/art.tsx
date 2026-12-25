import { useId } from 'react';
import { siApple, siGrab, siInstagram, siMcdonalds, siSpotify } from 'simple-icons';
import type { Brand } from '../data';

export type ArtName = 'invest' | 'flower' | 'siren' | 'coffee' | 'fuel';

const BRANDS: Record<Brand, { path: string; fill: string; size: number }> = {
  apple: { path: siApple.path, fill: '#000', size: 0.5 },
  spotify: { path: siSpotify.path, fill: '#2ebd59', size: 0.6 },
  mcdonalds: { path: siMcdonalds.path, fill: '#f2b81f', size: 0.44 },
  grab: { path: siGrab.path, fill: '#35bd81', size: 0.82 },
  instagram: { path: siInstagram.path, fill: '', size: 0.56 },
};

export function BrandBadge({ brand, size }: { brand: Brand; size: number }) {
  const id = useId();
  const mark = BRANDS[brand];
  return (
    <span className="badge" style={{ width: size, height: size }} aria-hidden>
      <svg width={size * mark.size} height={size * mark.size} viewBox="0 0 24 24">
        {brand === 'instagram' && (
          <linearGradient id={id} x1="0" y1="1" x2=".8" y2="0">
            <stop offset="0" stopColor="#fdb44b" />
            <stop offset=".35" stopColor="#f0605f" />
            <stop offset=".7" stopColor="#c04a9d" />
            <stop offset="1" stopColor="#7b5bd0" />
          </linearGradient>
        )}
        {/* The Grab mark is drawn as double lines; a stroke closes them into solid letters. */}
        <path
          d={mark.path}
          fill={mark.fill || `url(#${id})`}
          stroke={brand === 'grab' ? mark.fill : undefined}
          strokeWidth=".55"
        />
      </svg>
    </span>
  );
}

/** Rounded tile with a small drawn picture, used by accounts, goals and budgets. */
export function ArtTile({ art, outlined }: { art: ArtName; outlined?: boolean }) {
  const className = `tile${art === 'invest' ? ' tile-invest' : outlined ? ' tile-outlined' : ''}`;
  return (
    <span className={className} aria-hidden>
      {ART[art]()}
    </span>
  );
}

const ART: Record<ArtName, () => React.ReactNode> = {
  invest: () => (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#fff" strokeWidth="2.7" strokeLinejoin="round">
      <path d="M11 5.4H4.4a2 2 0 0 0-2 2v11.2a2 2 0 0 0 2 2h17.2a2 2 0 0 0 2-2V7.4a2 2 0 0 0-2-2h-5.4l-2.6 2.2z" />
      <path d="M7.7 11.7h3.2v3.2H7.7zM15.1 11.7h3.2v3.2h-3.2z" fill="#fff" stroke="none" />
    </svg>
  ),
  flower: Flower,
  siren: Siren,
  coffee: Coffee,
  fuel: Fuel,
};

function Flower() {
  const id = useId();
  const petal = 'M16 16.5C10.5 13.5 8.3 8 11 4.8c1.5-1.8 3.4-1 5-2 1.6 1 3.5.2 5 2 2.7 3.2.5 8.7-5 11.7z';
  return (
    <svg width="27" height="27" viewBox="0 0 32 32">
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="16" cy="16.5" r="15">
        <stop offset="0" stopColor="#8f0f33" />
        <stop offset=".35" stopColor="#d92a55" />
        <stop offset="1" stopColor="#f7688a" />
      </radialGradient>
      <path d="M7 21c-3.5 1.5-5 5-4.6 8 4 .6 7.8-1 9.6-4.5zM25 21c3.5 1.5 5 5 4.6 8-4 .6-7.8-1-9.6-4.5z" fill="#4f8f3a" />
      {[0, 72, 144, 216, 288].map((turn) => (
        <path key={turn} d={petal} transform={`rotate(${turn} 16 16.5)`} fill={`url(#${id})`} stroke="#c01f49" strokeWidth=".5" />
      ))}
      <path d="M16 16.5 20.5 9" stroke="#ffd25e" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="20.8" cy="8.5" r="1.5" fill="#ffc42e" />
      <circle cx="19" cy="8.7" r=".9" fill="#ffdf7e" />
    </svg>
  );
}

function Siren() {
  const id = useId();
  return (
    <svg width="25" height="25" viewBox="0 0 32 32">
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ff6a55" />
        <stop offset=".5" stopColor="#e52f22" />
        <stop offset="1" stopColor="#a81410" />
      </linearGradient>
      <path d="M7 27V8.5C7 5 9.5 3 13 3h6c3.5 0 6 2 6 5.5V27z" fill={`url(#${id})`} />
      <path d="M5.5 25h21a1.5 1.5 0 0 1 1.5 1.5V28a1.5 1.5 0 0 1-1.5 1.5h-21A1.5 1.5 0 0 1 4 28v-1.5A1.5 1.5 0 0 1 5.5 25z" fill="#5a5f6b" />
      <path d="M5.5 25h21a1.5 1.5 0 0 1 1.4 1H4.1a1.5 1.5 0 0 1 1.4-1z" fill="#8b919e" />
      <path d="M15.5 7.5l1.3 4.3 3.9-2.2-2.2 3.9 4.3 1.3-4.3 1.3 2.2 3.9-3.9-2.2-1.3 4.3-1.3-4.3-3.9 2.2 2.2-3.9-4.3-1.3 4.3-1.3-2.2-3.9 3.9 2.2z" fill="#fff" />
      <path d="M10 8.5C10 6.7 11.2 5.5 13 5.5" stroke="#ffc3b8" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Coffee() {
  const id = useId();
  return (
    <svg width="27" height="27" viewBox="0 0 32 32">
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f7f6f4" />
        <stop offset="1" stopColor="#b9b6b2" />
      </linearGradient>
      <path d="M13 8c-1.5-1.5 1.5-2.5 0-4.5M17.5 8c-1.5-1.5 1.5-2.5 0-4.5" stroke="#cfcbc7" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <ellipse cx="15.5" cy="24.5" rx="13.5" ry="4" fill="#a9a6a2" />
      <ellipse cx="15.5" cy="23.6" rx="13.5" ry="3.9" fill="#e6e4e1" />
      <path d="M23 14.5c5-1 6.5 5-1.5 6.5" stroke="#c6c3bf" strokeWidth="2" fill="none" />
      <path d="M6 13.5c0 6 3 10.5 9.5 10.5S25 19.5 25 13.5z" fill={`url(#${id})`} />
      <ellipse cx="15.5" cy="13.5" rx="9.5" ry="3.3" fill="#f3f1ee" />
      <ellipse cx="15.5" cy="13.8" rx="8.1" ry="2.5" fill="#3c2317" />
    </svg>
  );
}

function Fuel() {
  const id = useId();
  return (
    <svg width="26" height="26" viewBox="0 0 32 32">
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f0574f" />
        <stop offset="1" stopColor="#b52423" />
      </linearGradient>
      <path d="M22 13c3 0 3 2 3 5v5c0 3 4 3 4 0V12l-4-4.5" stroke="#6d6f76" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v22H5z" fill={`url(#${id})`} />
      <rect x="3.5" y="27" width="20" height="3" rx="1.2" fill="#7c2322" />
      <rect x="8" y="6" width="11" height="5.5" rx="1.2" fill="#fbe9e6" />
      <circle cx="13.5" cy="19" r="4.6" fill="#fff" />
      <path d="M13.5 16.3c1.5 1.8 2.1 2.7 2.1 3.5a2.1 2.1 0 0 1-4.2 0c0-.8.6-1.7 2.1-3.5z" fill="#3b3b42" />
    </svg>
  );
}

/** Small portraits: the owner, and the partner who shares the savings account. */
export function Portrait({ who, size }: { who: 'owner' | 'partner'; size: number }) {
  const owner = who === 'owner';
  const hair = owner ? '#1d1a1b' : '#6b4630';
  const skin = owner ? '#d9a27c' : '#e3ad89';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <ellipse cx="10.2" cy="21" rx="2" ry="3" fill={skin} />
      <ellipse cx="29.8" cy="21" rx="2" ry="3" fill={skin} />
      <path d="M10.5 15c0-6 4-9 9.5-9s9.5 3 9.5 9v8c0 7-4.5 11.5-9.5 11.5S10.5 30 10.5 23z" fill={skin} />
      <path d="M10.5 21c1.5 1.5 2 4 4 4.2 2 .2 3.5-1.2 5.5-1.2s3.5 1.4 5.5 1.2c2-.2 2.5-2.7 4-4.2v3c0 7.5-4.5 12-9.5 12s-9.5-4.5-9.5-12z" fill={hair} />
      <path d="M16.3 27.6c2.2-1 5.2-1 7.4 0-1.2 2.2-6.2 2.2-7.4 0z" fill={owner ? '#fff' : '#b5564c'} />
      {owner && <path d="M9.6 19C8 9 12.5 3.5 21 3.5c7 0 11 4.5 9.4 15.5-1.4-2-1.8-4.5-2.4-6.5-5 1-11 .5-15.5-1-1 2-1.5 5-2.9 7.5z" fill={hair} />}
      <path d="M13.5 15.8c1.2-.9 2.9-.9 4 0M22.5 15.8c1.2-.9 2.9-.9 4 0" stroke={hair} strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <circle cx="15.7" cy="19.3" r="1.15" fill="#221a18" />
      <circle cx="24.3" cy="19.3" r="1.15" fill="#221a18" />
      {owner && (
        <g fill="rgb(255 255 255 / .14)" stroke="#3a3032" strokeWidth="1">
          <circle cx="15.6" cy="19.4" r="3.7" />
          <circle cx="24.4" cy="19.4" r="3.7" />
          <path d="M19.3 19c.4-.4 1-.4 1.4 0" />
        </g>
      )}
      <path d="M19.3 22.7c.5.4.9.4 1.4 0" stroke="#a8694a" strokeWidth="1" strokeLinecap="round" fill="none" />
    </svg>
  );
}
