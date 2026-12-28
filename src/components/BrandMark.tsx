import { useId } from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Viper mark: a top-down pit-viper head with slit eyes and a forked tongue on
 * an obsidian tile. Identical geometry to public/favicon.svg so the in-app
 * logo and the browser tab icon stay in sync.
 */
export function BrandMark({ size, className }: BrandMarkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const tileId = `vkb-tile-${uid}`;
  const headId = `vkb-head-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={tileId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#16241b" />
          <stop offset="1" stopColor="#060b08" />
        </linearGradient>
        <linearGradient id={headId} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor="#e2fe8c" />
          <stop offset="1" stopColor="#b1df3b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${tileId})`} />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="14"
        fill="none"
        stroke="#c9f24f"
        strokeOpacity="0.34"
        strokeWidth="2"
      />
      <path
        d="M32 47.5 L15.4 24.6 L21.6 10.6 L32 15.6 L42.4 10.6 L48.6 24.6 Z"
        fill={`url(#${headId})`}
      />
      <path d="M32 15.6 L42.4 10.6 L48.6 24.6 L32 47.5 Z" fill="#06110a" fillOpacity="0.16" />
      <path d="M32 17.4 V 42.4" fill="none" stroke="#06110a" strokeOpacity="0.26" strokeWidth="1.3" />
      <g fill="#07110b">
        <path
          d="M-5.4 0 C-3.4 -2.2 2.2 -2.2 5.4 0 C2.2 2.2 -3.4 2.2 -5.4 0 Z"
          transform="translate(23.9 24.7) rotate(40)"
        />
        <path
          d="M-5.4 0 C-3.4 -2.2 2.2 -2.2 5.4 0 C2.2 2.2 -3.4 2.2 -5.4 0 Z"
          transform="translate(40.1 24.7) rotate(-40)"
        />
      </g>
      <path
        d="M32 47 V 51.4 M32 51.4 L28.9 55.6 M32 51.4 L35.1 55.6"
        fill="none"
        stroke="#c9f24f"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
