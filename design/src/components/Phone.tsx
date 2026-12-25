import type { ReactNode } from 'react';

export function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="phone">
      <i className="key key-action" />
      <i className="key key-up" />
      <i className="key key-down" />
      <i className="key key-power" />
      <div className="phone-screen">
        {children}
        <div className="status-bar" aria-hidden>
          <span>9:41</span>
          <svg width="70" height="14" viewBox="0 0 70 14" fill="#fff">
            <rect x="0" y="8.6" width="3" height="4" rx=".9" />
            <rect x="4.8" y="6.4" width="3" height="6.2" rx=".9" />
            <rect x="9.6" y="3.8" width="3" height="8.8" rx=".9" />
            <rect x="14.4" y="1.2" width="3" height="11.4" rx=".9" />
            <g fill="none" stroke="#fff" strokeWidth="2.1">
              <path d="M24 5.3a10.2 10.2 0 0 1 14 0" />
              <path d="M26.7 8.2a6.3 6.3 0 0 1 8.6 0" />
            </g>
            <path d="M31 13l-2.3-2.4a3.3 3.3 0 0 1 4.6 0z" />
            <rect x="44.6" y="1.1" width="22" height="11.6" rx="3.6" fill="none" stroke="#fff" opacity=".45" />
            <rect x="46.2" y="2.7" width="18.8" height="8.4" rx="2.3" />
            <path d="M68 5v3.8c.9-.3 1.4-1 1.4-1.9S68.9 5.3 68 5z" opacity=".5" />
          </svg>
        </div>
        <div className="island" />
        <div className="home-indicator" />
      </div>
    </div>
  );
}
