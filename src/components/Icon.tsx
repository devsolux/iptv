const paths = {
  channels:
    'M5.5 5h13A2.5 2.5 0 0 1 21 7.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 14.5v-7A2.5 2.5 0 0 1 5.5 5ZM8.5 20.5h7',
  guide:
    'M6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11A2.5 2.5 0 0 1 6.5 4ZM4 9h16M9 9v11M12.5 13h4M12.5 16.5h4',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z',
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z',
  sources:
    'M5.5 9.5h13A2.5 2.5 0 0 1 21 12v6a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18v-6a2.5 2.5 0 0 1 2.5-2.5ZM5.5 6.5h13M8 3.5h8',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.7 4.3L20 20',
  play: 'M7 5.2v13.6a1 1 0 0 0 1.53.85l10.8-6.8a1 1 0 0 0 0-1.7L8.53 4.35A1 1 0 0 0 7 5.2Z',
  back: 'm14.5 5-7 7 7 7',
  next: 'm9.5 5 7 7-7 7',
  refresh: 'M20 12a8 8 0 1 1-2.34-5.66L20 8.5M20 4v4.5h-4.5',
  close: 'm6 6 12 12M18 6 6 18',
  more: 'M6.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM13.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM20.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  pause:
    'M8 5h1.5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM14.5 5H16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  rewind: 'M4 12.5a8 8 0 1 0 2.34-5.66L4 9M4 4.5V9h4.5',
  forward: 'M20 12.5a8 8 0 1 1-2.34-5.66L20 9M20 4.5V9h-4.5',
  live: 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8',
  volume: 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4H4ZM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11',
  volumeOff: 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4H4ZM16.5 9.5l5 5M21.5 9.5l-5 5',
  fullscreen:
    'M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15',
  fullscreenExit: 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5',
  settings:
    'M4 7h9M17 7h3M4 17h3M11 17h9M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  info: 'M12 11v5M12 7.8v.1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  warning: 'M12 8v5M12 16.2v.1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
} as const;
type IconName = keyof typeof paths;
const solid: ReadonlySet<IconName> = new Set<IconName>(['play', 'pause', 'more']);
/** These point along the reading direction. */
const directional: ReadonlySet<IconName> = new Set<IconName>(['back', 'next']);

export function Icon({
  name,
  size = 22,
  filled = solid.has(name),
}: {
  name: IconName;
  size?: number;
  filled?: boolean;
}) {
  return (
    <svg
      className={directional.has(name) ? 'directional' : undefined}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
      {(name === 'rewind' || name === 'forward') && (
        <text
          x="12"
          y="15.6"
          textAnchor="middle"
          fontSize="8"
          fontWeight="700"
          fill="currentColor"
          stroke="none"
        >
          10
        </text>
      )}
    </svg>
  );
}
