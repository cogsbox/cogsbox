const paths = {
  plugin: "M8 3v6m8-6v6M5 9h14v3a7 7 0 0 1-14 0V9Zm7 10v3",
  code: "m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18",
  client: "M3 4h18v13H3zM8 21h8m-4-4v4",
  database: "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0",
  folder: "M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z",
  spark: "M10 4Q10 13 2 14Q10 14 10 22Q11 14 18 14Q10 13 10 4ZM19 2v6m-3-3h6",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  sort: "m8 9 4-5 4 5m-8 6 4 5 4-5",
  up: "M12 20V4m-7 7 7-7 7 7",
  left: "M20 12H4m7-7-7 7 7 7",
  down: "M12 4v16m-7-7 7 7 7-7",
  right: "M4 12h16m-7-7 7 7-7 7",
  install: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  shape: "m12 2 9 5v10l-9 5-9-5V7l9-5Zm-9 5 9 5 9-5m-9 5v10",
  state: "m12 2 10 5-10 5L2 7l10-5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  play: "M6 4v16l14-8Z",
  copy: "M9 8h11v13H9zM5 16H3V3h11v2",
  close: "m5 5 14 14M19 5 5 19",
  tick: "m4 12 5 5L20 6",
};
export function Icon({ name, size = 16 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Logo() {
  return (
    <svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">
      <rect x="12.6" y="0.6" width="6.8" height="9" rx="1" transform="rotate(0 16 16)" />
      <rect x="12.6" y="0.6" width="6.8" height="9" rx="1" transform="rotate(45 16 16)" />
      <rect x="12.6" y="0.6" width="6.8" height="9" rx="1" transform="rotate(90 16 16)" />
      <rect x="12.6" y="0.6" width="6.8" height="9" rx="1" transform="rotate(135 16 16)" />
      <rect x="12.6" y="0.6" width="6.8" height="9" rx="1" transform="rotate(180 16 16)" />
      <rect x="12.6" y="0.6" width="6.8" height="9" rx="1" transform="rotate(225 16 16)" />
      <rect x="12.6" y="0.6" width="6.8" height="9" rx="1" transform="rotate(270 16 16)" />
      <rect x="12.6" y="0.6" width="6.8" height="9" rx="1" transform="rotate(315 16 16)" />
      <circle cx="16" cy="16" r="12.8" />
      <path d="M16 7.3 23.6 11.6V20.4L16 24.7 8.4 20.4V11.6Z" fill="var(--paper)" />
      <path d="m8 11.4 8 4.6 8-4.6M16 16v9" stroke="currentColor" strokeWidth="1.8" fill="none" />
    </svg>
  );
}
export function Loupe() {
  return (
    <svg viewBox="0 0 330 200">
      <defs>
        <pattern id="cbhatch" patternUnits="userSpaceOnUse" width="4" height="4">
          <path d="M0 4 4 0M-1 1 1-1M3 5 5 3" stroke="#241e2c" strokeWidth="1.1" />
        </pattern>
        <pattern id="cbdots" patternUnits="userSpaceOnUse" width="4" height="4">
          <circle cx="2" cy="2" r="1" fill="var(--ink)" />
        </pattern>
      </defs>
      <g fill="none" stroke="var(--ink)" strokeWidth="1.1">
        <path
          d="M17 102 200 8M19 132l119 61M301 142l-97 50M182 33l112 57"
          strokeDasharray="4 4"
          opacity=".56"
        />
        <path d="M42 47h12m-6-6v12M268 51h12m-6-6v12M65 164h10m-5-5v10" />
        <circle cx="245" cy="30" r="3" />
        <circle cx="35" cy="133" r="3" />
      </g>
      <path d="m48 124 115-60 115 59-112 66Z" fill="url(#cbdots)" opacity=".6" />
      <g stroke="#211e29" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        <path d="m42 107 87-48 116 58v9l-87 49-116-58Z" fill="var(--state)" />
        <path d="m158 166 87-49v9l-87 49Z" fill="url(#cbhatch)" />
        <path d="m42 107 87-48 116 58-87 49Z" fill="color-mix(in srgb,var(--state) 48%,#fff)" />
        <path d="m42 91 87-48 116 58v9l-87 49-116-58Z" fill="var(--shape)" />
        <path d="m158 150 87-49v9l-87 49Z" fill="url(#cbhatch)" />
        <path d="m42 91 87-48 116 58-87 49Z" fill="#fffdf5" />
        <path d="m42 91 87-48 14 7-87 48Z" fill="color-mix(in srgb,var(--shape) 66%,#fff)" />
        <path
          d="m73 96 28-15m-18 21 39-21m-26 27 13-7m-3 13 27-15m-16 20 41-22m-29 28 24-13m-11 20 35-19m-22 25 43-23"
          fill="none"
          strokeWidth="3.1"
        />
        <path d="m102 105 17-9m21 21 26-14m-19 32 15-8" stroke="var(--shape)" strokeWidth="4" />
        <path d="m195 97 35 23-7 9-36-24Z" fill="var(--state)" />
        <path d="m220 107 65 43q7 6-1 17t-16 6l-64-44q-6-6 1-16t15-6Z" fill="var(--state)" />
        <path d="m205 122 67 45 12-11-1 13-13 5-65-44Z" fill="url(#cbhatch)" stroke="none" />
        <path d="m218 113 55 36" stroke="#ffeecf" strokeWidth="3" />
        <ellipse
          cx="277"
          cy="162"
          rx="9"
          ry="14"
          transform="rotate(34 277 162)"
          fill="color-mix(in srgb,var(--state) 60%,#fff)"
        />
        <path d="M112 67a51 51 0 0 1 102 0v9a51 51 0 0 1-102 0Z" fill="var(--shape)" />
        <path d="M112 67a51 51 0 0 1 102 0v9a51 51 0 0 1-102 0Z" fill="url(#cbhatch)" />
        <circle cx="163" cy="66" r="51" fill="color-mix(in srgb,var(--shape) 55%,#fff)" />
        <circle cx="163" cy="66" r="42" fill="#ebe8ff" />
        <path d="M127 75q-5-44 39-45M179 99q11-5 16-17" stroke="#fff" strokeWidth="5" fill="none" />
        <path d="m149 55-12 11 12 11m28-22 12 11-12 11m-10-27-9 32" fill="none" strokeWidth="4.5" />
        <path d="M88 33q2 15 16 17-14 2-16 17-2-15-16-17 14-2 16-17Z" fill="var(--state)" />
        <path d="M231 51q2 14 15 15-13 2-15 15-2-13-15-15 13-1 15-15Z" fill="#fffdf5" />
      </g>
    </svg>
  );
}
