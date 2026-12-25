interface PressSvgProps {
  pressIndex: number;
  intervalMs: number;
  running: boolean;
  pulse: boolean;
}

export function PressSvg({ pressIndex, intervalMs, running, pulse }: PressSvgProps) {
  const progressive = pressIndex >= 1;
  const motorized = pressIndex >= 4;

  return (
    <svg
      className={`press-svg${running ? " is-running" : ""}${pulse ? " is-pulse" : ""}`}
      viewBox="0 0 120 132"
      role="img"
      aria-label="Reloading press"
      style={{ ["--stroke-ms" as string]: `${intervalMs}ms` }}
    >
      <rect className="press-base" x="18" y="112" width="84" height="12" rx="3" />
      <rect className="press-foot" x="28" y="104" width="18" height="10" rx="2" />
      <rect className="press-foot" x="74" y="104" width="18" height="10" rx="2" />
      <rect className={`press-frame${progressive ? " is-dillon" : ""}`} x="34" y="22" width="16" height="84" rx="3" />
      <rect className={`press-frame${progressive ? " is-dillon" : ""}`} x="78" y="34" width="10" height="72" rx="3" />
      <rect className={`press-head${progressive ? " is-dillon" : ""}`} x="28" y="16" width="68" height="14" rx="3" />
      {progressive ? <circle className="press-plate" cx="64" cy="78" r="16" /> : null}
      {progressive ? <circle className="press-plate-hub" cx="64" cy="78" r="4" /> : null}
      <rect className="press-ram" x="58" y="40" width="12" height="46" rx="2" />
      <rect className="press-die" x="55" y="34" width="18" height="10" rx="2" />
      <line className="press-handle" x1="70" y1="86" x2="104" y2="48" />
      <circle className="press-knob" cx="106" cy="45" r="7" />
      {motorized ? <rect className="press-motor" x="86" y="90" width="18" height="14" rx="3" /> : null}
    </svg>
  );
}
