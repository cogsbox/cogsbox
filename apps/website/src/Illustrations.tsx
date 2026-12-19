export function AgentArt() {
  return (
    <svg viewBox="0 0 260 146" width="260" height="146" aria-hidden="true">
      <defs>
        <pattern id="cb-agent-hatch" patternUnits="userSpaceOnUse" width="4" height="4">
          <path d="M-1 1 1-1M0 4 4 0M3 5 5 3" stroke="#211e29" opacity=".65" />
        </pattern>
        <pattern id="cb-agent-dots" patternUnits="userSpaceOnUse" width="4" height="4">
          <circle cx="2" cy="2" r="1" fill="#211e29" />
        </pattern>
      </defs>
      <g
        stroke="#211e29"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <g strokeWidth="1.2">
          <path
            d="M10 100 228 29M32 17l185 109M36 87l82 47 124-40"
            strokeDasharray="4 4"
            opacity=".55"
          />
          <path d="M61 20h10m-5-5v10M219 96h12m-6-6v12M33 108h8m-4-4v8" />
          <circle cx="243" cy="67" r="2.8" />
          <circle cx="72" cy="119" r="2.8" />
        </g>
        <path d="M79 106l74-21 37 25-75 23Z" stroke="none" fill="url(#cb-agent-dots)" />
        <g className="cb-bot">
          <path
            d="M79 52Q79 43 88 41L142 27Q149 25 155 30L174 43Q179 47 179 56V89Q179 98 171 101L115 117Q107 119 101 114L84 101Q79 97 79 89Z"
            fill="#fffef9"
          />
          <path d="M80 46 104 64 107 117Q104 117 100 113L84 101Q79 97 79 89V52Z" fill="#bc9eff" />
          <path
            d="M80 46 104 64 107 117Q104 117 100 113L84 101Q79 97 79 89V52Z"
            fill="url(#cb-agent-hatch)"
            stroke="none"
          />
          <path
            d="M112 60 169 44Q179 41 179 54V89Q179 98 171 101L115 117Q103 120 103 109V72Q103 63 112 60Z"
            fill="#eee9ff"
          />
          <g transform="matrix(1 -.28 0 1 111 70)">
            <rect width="60" height="38" rx="10" fill="#252332" />
            <path d="M5 15v-4q0-6 6-6h13" stroke="#77728b" strokeWidth="1.4" />
            <path d="M18 15v8M43 15v8" stroke="#baf9d8" strokeWidth="6.5" />
            <path d="M27 25q3.5 4 7 0" stroke="#baf9d8" strokeWidth="2.2" />
          </g>
          <g transform="matrix(1 .7 0 1 88 78)">
            <rect x="-10" y="-11" width="16" height="24" rx="6" fill="#ffac67" />
            <rect x="-14" y="-8" width="14" height="24" rx="6" fill="#ffcd9f" />
            <path d="M-7 0v8" />
          </g>
          <ellipse cx="124" cy="44" rx="10" ry="4" fill="#ad91f3" />
          <path d="M124 43V20" strokeWidth="3" />
          <circle cx="124" cy="15" r="7" fill="var(--state)" />
          <path d="M121 14q0-2 3-2" stroke="white" />
        </g>
        <g transform="translate(17 53) skewY(-15)">
          <rect x="4" y="4" width="41" height="33" rx="5" fill="#a585ff" />
          <rect width="41" height="33" rx="5" fill="#d9ccff" />
          <path d="m13 11-6 6 6 5m15-11 6 6-6 5M23 8l-5 17" strokeWidth="2.5" />
        </g>
        <g transform="translate(195 34) skewY(-15)">
          <path d="M5 5h35q5 0 5 6v21q0 6-6 6H20L9 46v-8H5Z" fill="var(--state)" />
          <path d="M0 6Q0 0 6 0H34Q41 0 41 6V27Q41 33 35 33H16L5 42V33Q0 33 0 27Z" fill="#ffd0a7" />
          <path d="m12 16 6 6L30 10" strokeWidth="3.5" />
        </g>
        <path d="M189 105q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11Z" fill="#fffef9" />
      </g>
    </svg>
  );
}

export function ShapeArt() {
  return (
    <svg width="280" height="226" viewBox="30 -3 280 226" aria-hidden="true">
      <defs>
        <pattern id="cb-shape-h" patternUnits="userSpaceOnUse" height="4" width="4">
          <path d="M-1 1 1-1M0 4 4 0M3 5 5 3" stroke="#211e29" strokeWidth="1" opacity=".7" />
        </pattern>
        <pattern id="cb-shape-d" patternUnits="userSpaceOnUse" height="4" width="4">
          <circle cx="2" cy="2" r="1.05" fill="var(--ink)" />
        </pattern>
      </defs>
      <g stroke="#211e29" strokeWidth="1.85" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M79 158 166 112 277 165 183 213Z"
          fill="url(#cb-shape-d)"
          stroke="none"
          opacity=".62"
        />
        <path
          d="M170 16V200M44 138l241-126M62 18l237 124M47 99l216 114M291 99 78 212"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity=".6"
        />
        <g transform="translate(170 100)">
          <path d="M-38 0 0-20 38 0 0 20Z" fill="color-mix(in srgb,var(--cur) 46%,#fff)" />
          <path d="M-38 0 0 20V59L-38 39Z" fill="color-mix(in srgb,var(--cur) 90%,#fff)" />
          <path d="M38 0 0 20V59L38 39Z" fill="color-mix(in srgb,var(--cur) 75%,#131224)" />
          <path d="M38 0 0 20V59L38 39Z" stroke="none" fill="url(#cb-shape-h)" />
          <path d="M-34 6v30l30 16" stroke="#ffffff" opacity=".6" fill="none" strokeWidth="1.2" />
        </g>
        <g transform="translate(127 122)">
          <path d="M-38 0 0-20 38 0 0 20Z" fill="color-mix(in srgb,var(--cur) 46%,#fff)" />
          <path d="M-38 0 0 20V59L-38 39Z" fill="color-mix(in srgb,var(--cur) 90%,#fff)" />
          <path d="M38 0 0 20V59L38 39Z" fill="color-mix(in srgb,var(--cur) 75%,#131224)" />
          <path d="M38 0 0 20V59L38 39Z" stroke="none" fill="url(#cb-shape-h)" />
          <path d="M-34 6v30l30 16" stroke="#ffffff" opacity=".6" fill="none" strokeWidth="1.2" />
        </g>
        <g transform="translate(213 122)">
          <path d="M-38 0 0-20 38 0 0 20Z" fill="color-mix(in srgb,var(--cur) 46%,#fff)" />
          <path d="M-38 0 0 20V59L-38 39Z" fill="color-mix(in srgb,var(--cur) 90%,#fff)" />
          <path d="M38 0 0 20V59L38 39Z" fill="color-mix(in srgb,var(--cur) 75%,#131224)" />
          <path d="M38 0 0 20V59L38 39Z" stroke="none" fill="url(#cb-shape-h)" />
          <path d="M-34 6v30l30 16" stroke="#ffffff" opacity=".6" fill="none" strokeWidth="1.2" />
        </g>
        <g transform="translate(170 145)">
          <path d="M-38 0 0-20 38 0 0 20Z" fill="color-mix(in srgb,var(--cur) 46%,#fff)" />
          <path d="M-38 0 0 20V59L-38 39Z" fill="color-mix(in srgb,var(--cur) 90%,#fff)" />
          <path d="M38 0 0 20V59L38 39Z" fill="color-mix(in srgb,var(--cur) 75%,#131224)" />
          <path d="M38 0 0 20V59L38 39Z" stroke="none" fill="url(#cb-shape-h)" />
          <path d="M-34 6v30l30 16" stroke="#ffffff" opacity=".6" fill="none" strokeWidth="1.2" />
        </g>
        <g transform="translate(170 49)">
          <path d="M-38 0 0-20 38 0 0 20Z" fill="color-mix(in srgb,var(--cur) 46%,#fff)" />
          <path d="M-38 0 0 20V59L-38 39Z" fill="color-mix(in srgb,var(--cur) 90%,#fff)" />
          <path d="M38 0 0 20V59L38 39Z" fill="color-mix(in srgb,var(--cur) 75%,#131224)" />
          <path d="M38 0 0 20V59L38 39Z" stroke="none" fill="url(#cb-shape-h)" />
          <path d="M-34 6v30l30 16" stroke="#ffffff" opacity=".6" fill="none" strokeWidth="1.2" />
        </g>
        <g className="cb-cube-left" transform="translate(127 71)">
          <path d="M-38 0 0-20 38 0 0 20Z" fill="color-mix(in srgb,var(--cur) 46%,#fff)" />
          <path d="M-38 0 0 20V59L-38 39Z" fill="color-mix(in srgb,var(--cur) 90%,#fff)" />
          <path d="M38 0 0 20V59L38 39Z" fill="color-mix(in srgb,var(--cur) 75%,#131224)" />
          <path d="M38 0 0 20V59L38 39Z" stroke="none" fill="url(#cb-shape-h)" />
          <path d="M-34 6v30l30 16" stroke="#ffffff" opacity=".6" fill="none" strokeWidth="1.2" />
        </g>
        <g className="cb-cube-right" transform="translate(213 71)">
          <path d="M-38 0 0-20 38 0 0 20Z" fill="color-mix(in srgb,var(--cur) 46%,#fff)" />
          <path d="M-38 0 0 20V59L-38 39Z" fill="color-mix(in srgb,var(--cur) 90%,#fff)" />
          <path d="M38 0 0 20V59L38 39Z" fill="color-mix(in srgb,var(--cur) 75%,#131224)" />
          <path d="M38 0 0 20V59L38 39Z" stroke="none" fill="url(#cb-shape-h)" />
          <path d="M-34 6v30l30 16" stroke="#ffffff" opacity=".6" fill="none" strokeWidth="1.2" />
        </g>
        <path
          d="M132 80v65m76-65v65m-38-51v66"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity=".6"
        />
        <g className="cb-cube" transform="translate(170 75)">
          <path d="M-38 0 0-20 38 0 0 20Z" fill="#fffdf7" />
          <path d="M-38 0 0 20V59L-38 39Z" fill="color-mix(in srgb,var(--cur) 46%,#fff)" />
          <path d="M38 0 0 20V59L38 39Z" fill="color-mix(in srgb,var(--cur) 75%,#131224)" />
          <path d="M38 0 0 20V59L38 39Z" stroke="none" fill="url(#cb-shape-h)" />
          <path d="M-34 6v30l30 16" stroke="#ffffff" opacity=".6" fill="none" strokeWidth="1.2" />
          <g transform="matrix(1 .52 0 1 -19 29)" fill="none" strokeWidth="3">
            <path d="M-4-10Q-9-10-8-4Q-8 0-12 0Q-8 0-8 4Q-9 10-4 10M4-10Q9-10 8-4Q8 0 12 0Q8 0 8 4Q9 10 4 10" />
          </g>
        </g>
        <path d="M136 95v18l7 4M204 95v18l-7 4" fill="none" strokeWidth="1.1" opacity=".5" />
      </g>
      <g stroke="var(--ink)" strokeWidth="1.3" fill="none">
        <path d="M43 139h12m-6-6v12M285 101h12m-6-6v12M71 49h8m-4-4v8M260 170h8m-4-4v8" />
        <circle cx="61" cy="111" r="3" />
        <circle cx="274" cy="65" r="3" />
      </g>
    </svg>
  );
}
export function StateArt() {
  return (
    <svg width="280" height="226" viewBox="30 -3 280 226" aria-hidden="true">
      <defs>
        <pattern id="cb-state-h" patternUnits="userSpaceOnUse" height="4" width="4">
          <path d="M-1 1 1-1M0 4 4 0M3 5 5 3" stroke="#211e29" strokeWidth="1" opacity=".7" />
        </pattern>
        <pattern id="cb-state-d" patternUnits="userSpaceOnUse" height="4" width="4">
          <circle cx="2" cy="2" r="1.05" fill="var(--ink)" />
        </pattern>
      </defs>
      <g stroke="#211e29" strokeWidth="1.85" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M79 158 166 112 277 165 183 213Z"
          fill="url(#cb-state-d)"
          stroke="none"
          opacity=".62"
        />
        <path
          d="M48 149 285 25M56 25 294 149M49 101l205 107M291 101 86 208"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity=".6"
        />
        <g className="cb-base-layer" transform="translate(170 144)">
          <path
            d="M-85 0V13Q-85 16-79 19L-10 55Q0 60 10 55L79 19Q85 16 85 13V0Z"
            fill="color-mix(in srgb,var(--cur) 90%,#fff)"
          />
          <path
            d="M0 4V57.4Q4 58 10 55L79 19Q85 16 85 13V0Z"
            fill="color-mix(in srgb,var(--cur) 75%,#131224)"
          />
          <path
            d="M0 4V57.4Q4 58 10 55L79 19Q85 16 85 13V0Z"
            fill="url(#cb-state-h)"
            stroke="none"
          />
          <path
            d="M-79-6-10-42Q0-47 10-42L79-6Q91 0 79 6L10 42Q0 47-10 42L-79 6Q-91 0-79-6Z"
            fill="color-mix(in srgb,var(--cur) 46%,#fff)"
          />
          <path
            d="M-72-5-9-38Q0-42 9-38L72-5Q82 0 72 5L9 38Q0 42-9 38L-72 5Q-82 0-72-5Z"
            stroke="#fffaf3"
            strokeWidth="1.6"
            fill="none"
          />
          <path d="M-68 19l19 10" stroke="#211e29" strokeWidth="3.4" />
          <path d="M-40 34l2 1m5 2.8 2 1m5 2.8 2 1" stroke="#fffaf0" strokeWidth="2.6" />
        </g>
        <path
          d="M98 108v38m144-38v38m-72 0v32"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity=".6"
        />
        <g transform="translate(170 102)">
          <path
            d="M-85 0V13Q-85 16-79 19L-10 55Q0 60 10 55L79 19Q85 16 85 13V0Z"
            fill="color-mix(in srgb,var(--cur) 90%,#fff)"
          />
          <path
            d="M0 4V57.4Q4 58 10 55L79 19Q85 16 85 13V0Z"
            fill="color-mix(in srgb,var(--cur) 75%,#131224)"
          />
          <path
            d="M0 4V57.4Q4 58 10 55L79 19Q85 16 85 13V0Z"
            fill="url(#cb-state-h)"
            stroke="none"
          />
          <path
            d="M-79-6-10-42Q0-47 10-42L79-6Q91 0 79 6L10 42Q0 47-10 42L-79 6Q-91 0-79-6Z"
            fill="color-mix(in srgb,var(--cur) 46%,#fff)"
          />
          <path
            d="M-72-5-9-38Q0-42 9-38L72-5Q82 0 72 5L9 38Q0 42-9 38L-72 5Q-82 0-72-5Z"
            stroke="#fffaf3"
            strokeWidth="1.6"
            fill="none"
          />
          <path d="M-68 19l19 10" stroke="#211e29" strokeWidth="3.4" />
          <path d="M-40 34l2 1m5 2.8 2 1m5 2.8 2 1" stroke="#fffaf0" strokeWidth="2.6" />
        </g>
        <path
          d="M98 68v38m144-38v38m-72 0v32"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity=".6"
        />
        <g className="cb-top-layer">
          <g transform="translate(170 60)">
            <path
              d="M-85 0V13Q-85 16-79 19L-10 55Q0 60 10 55L79 19Q85 16 85 13V0Z"
              fill="color-mix(in srgb,var(--cur) 90%,#fff)"
            />
            <path
              d="M0 4V57.4Q4 58 10 55L79 19Q85 16 85 13V0Z"
              fill="color-mix(in srgb,var(--cur) 75%,#131224)"
            />
            <path
              d="M0 4V57.4Q4 58 10 55L79 19Q85 16 85 13V0Z"
              fill="url(#cb-state-h)"
              stroke="none"
            />
            <path
              d="M-79-6-10-42Q0-47 10-42L79-6Q91 0 79 6L10 42Q0 47-10 42L-79 6Q-91 0-79-6Z"
              fill="color-mix(in srgb,var(--cur) 46%,#fff)"
            />
            <path
              d="M-72-5-9-38Q0-42 9-38L72-5Q82 0 72 5L9 38Q0 42-9 38L-72 5Q-82 0-72-5Z"
              stroke="#fffaf3"
              strokeWidth="1.6"
              fill="none"
            />
            <path d="M-68 19l19 10" stroke="#211e29" strokeWidth="3.4" />
            <path d="M-40 34l2 1m5 2.8 2 1m5 2.8 2 1" stroke="#fffaf0" strokeWidth="2.6" />
          </g>
          <path d="M130 60 170 39 210 60 170 81Z M130 60h80" fill="none" strokeWidth="2" />
          <g transform="translate(170 39)">
            <path
              d="M-10-6v6a10 5.5 0 0 0 20 0v-6Z"
              fill="color-mix(in srgb,var(--cur) 75%,#131224)"
            />
            <ellipse cy="-6" rx="10" ry="5.5" fill="#fffaf0" />
          </g>
          <g transform="translate(130 60)">
            <path
              d="M-10-6v6a10 5.5 0 0 0 20 0v-6Z"
              fill="color-mix(in srgb,var(--cur) 75%,#131224)"
            />
            <ellipse cy="-6" rx="10" ry="5.5" fill="#fffaf0" />
          </g>
          <g transform="translate(210 60)">
            <path
              d="M-10-6v6a10 5.5 0 0 0 20 0v-6Z"
              fill="color-mix(in srgb,var(--cur) 75%,#131224)"
            />
            <ellipse cy="-6" rx="10" ry="5.5" fill="#fffaf0" />
          </g>
          <g transform="translate(170 81)">
            <path
              d="M-10-6v6a10 5.5 0 0 0 20 0v-6Z"
              fill="color-mix(in srgb,var(--cur) 75%,#131224)"
            />
            <ellipse cy="-6" rx="10" ry="5.5" fill="#fffaf0" />
          </g>
          <path d="M166 54l5-3 6 3v7l-6 3-5-3Z" fill="#211e29" />
        </g>
      </g>
      <g stroke="var(--ink)" strokeWidth="1.3" fill="none">
        <path d="M43 139h12m-6-6v12M285 101h12m-6-6v12M71 49h8m-4-4v8M260 170h8m-4-4v8" />
        <circle cx="61" cy="111" r="3" />
        <circle cx="274" cy="65" r="3" />
      </g>
    </svg>
  );
}

export function ComparisonMark({ kind }: { kind: "cross" | "tick" }) {
  const tick = kind === "tick";
  const d = tick ? "M10 32 25 47 54 13" : "M15 13 49 49 M49 13 15 49";
  return (
    <svg
      className="cb-comparison-mark"
      aria-hidden="true"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} strokeWidth="14" transform="translate(1 2)" />
      <path d={d} strokeWidth="14" />
      <path d={d} strokeWidth="10" stroke={tick ? "#55d691" : "#ff746b"} />
    </svg>
  );
}

export function RuleArt({
  kind,
}: {
  kind: "selection" | "relations" | "lookup" | "reactivity" | "views" | "plugin";
}) {
  return (
    <svg
      className="cb-rule-art"
      viewBox="0 0 148 94"
      width="148"
      height="94"
      aria-hidden="true"
      fill="none"
      stroke="#25232c"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      <path d="M12 49h7m-3.5-3.5v7M129 23h6m-3-3v6M119 75h6m-3-3v6" strokeWidth="1.1" />
      <ellipse cx="74" cy="81" rx="41" ry="4.5" fill="#ded9ea" stroke="none" />
      {kind === "reactivity" && (
        <g transform="rotate(-5 74 46)">
          <rect x="27" y="15" width="94" height="62" rx="5" fill="#ed8841" />
          <rect x="27" y="11" width="94" height="62" rx="5" fill="#fffef9" />
          <path d="M27 24h94M35 18h.1m5 0h.1m5 0h.1M38 61h42" />
          <rect x="23" y="31" width="81" height="22" rx="4" fill="#ffcfaa" />
          <path d="M34 42h14l6-6 7 12 7-12 6 6h16" />
          <path d="M110 27 87 53h13l-6 21 27-31h-14Z" fill="#c8b5ff" />
        </g>
      )}
      {kind === "views" && (
        <>
          <g transform="rotate(-8 55 42)">
            <rect x="27" y="10" width="55" height="62" rx="5" fill="#ffad6d" />
            <path d="M27 24h55M35 17h.1m5 0h.1m5 0h.1M37 34h34M37 61h29" />
            <rect x="33" y="41" width="43" height="13" rx="3" fill="#fffef9" />
            <path d="M39 47.5h19m7 0h5" />
          </g>
          <g transform="rotate(7 97 52)">
            <rect x="71" y="25" width="54" height="54" rx="5" fill="#c8b5ff" />
            <path d="M71 39h54M79 32h.1m5 0h.1m5 0h.1M81 68h29" />
            <rect x="77" y="46" width="42" height="13" rx="3" fill="#fffef9" />
            <path d="M83 52.5h19m7 0h5" />
          </g>
        </>
      )}
      {kind === "lookup" && (
        <>
          <g transform="rotate(-9 64 47)">
            <rect x="37" y="14" width="53" height="64" rx="4" fill="#af92ff" />
            <path d="M45 10h35l15 15v44q0 4-4 4H45q-4 0-4-4V14q0-4 4-4Z" fill="#fffef9" />
            <path d="M80 10v15h15" fill="#e6dcff" />
            <path d="M50 24h17M50 33h32M50 53h29M50 62h18" />
            <path d="M50 43h31" stroke="#b298ff" strokeWidth="6" />
          </g>
          <g transform="rotate(-4 89 45)">
            <path d="M98 56l20 20" strokeWidth="11" />
            <path d="M98 56l20 20" stroke="#ffad6d" strokeWidth="7.5" />
            <circle cx="86" cy="44" r="21" fill="#c8b5ff" />
            <circle cx="86" cy="44" r="16" fill="#fffef9" />
            <path d="M73 44h26" stroke="#ccbaff" strokeWidth="8" />
            <path d="M72 44h20M76 37h10M76 51h17" />
          </g>
        </>
      )}
      {kind === "relations" && (
        <>
          <path d="M74 31v13H44v13m30-13h30v13" strokeWidth="2.5" />
          {[
            [74, 21],
            [44, 65],
            [104, 65],
          ].map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <rect x="-21" y="-10" width="42" height="25" rx="4" fill="#9471e5" />
              <rect
                x="-21"
                y="-13"
                width="42"
                height="25"
                rx="4"
                fill={x === 74 ? "#ffbd87" : "#d9ccff"}
              />
              <path d="M-13-4h26m-26 8h15" />
            </g>
          ))}
        </>
      )}
      {kind === "plugin" && (
        <g transform="rotate(-10 74 46)">
          <path d="M24 25h39v17a10 10 0 1 1 0 15v17H24Z" fill="#c8b5ff" />
          <path d="M77 24h14a10 10 0 1 1 16 0h14v50H77V61a14 14 0 0 0 0-24Z" fill="#ffad6d" />
          <path d="m37 43-7 7 7 7m12-14 7 7-7 7m51-16v16m-8-8h16" strokeWidth="2.5" />
        </g>
      )}
      {kind === "selection" && (
        <g transform="rotate(-5 74 46)">
          <rect x="31" y="14" width="86" height="66" rx="5" fill="#af92ff" />
          <rect x="31" y="10" width="86" height="66" rx="5" fill="#fffef9" />
          <path d="M31 24v-9q0-5 5-5h76q5 0 5 5v9Z" fill="#d8c9ff" />
          <path d="M38 17h.1m5 0h.1m5 0h.1" strokeWidth="2.8" />
          {[31, 45, 59].map((y, index) => (
            <g key={y} transform={`translate(40 ${y})`}>
              <rect width="10" height="10" rx="1.5" fill={index === 1 ? "#fffef9" : "#b69aff"} />
              {index !== 1 && <path d="m2 4 3 3 6-8" />}
              <path d="M17 5h29m6 0h7" />
            </g>
          ))}
          <path d="m94 51 31 14-13 3-5 13Z" fill="#ffae70" />
        </g>
      )}
    </svg>
  );
}
