// 16px switcher icons, drawn on a 16 unit grid in currentColor

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export const MEEPLE_PATH =
  "M50 6C41 6 34 13 34 22C34 27 36 31 39 34C27 36 9 40 5 48C2 54 9 58 19 58C23 58 27 57 30 56L18 86C16 91 19 94 24 94L40 94C43 94 45 92 46 90L50 80L54 90C55 92 57 94 60 94L76 94C81 94 84 91 82 86L70 56C73 57 77 58 81 58C91 58 98 54 95 48C91 40 73 36 61 34C64 31 66 27 66 22C66 13 59 6 50 6Z";

function DefaultIcon() {
  return (
    <svg viewBox="0 0 16 16" {...stroke}>
      <circle cx="8" cy="8" r="5.25" />
      <circle cx="8" cy="8" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  );
}

function RtsIcon() {
  return (
    <svg viewBox="0 0 16 16" {...stroke}>
      <path d="M2.75 2.75 10 10M8.75 11.25l2.5-2.5M10.5 10.5l2.5 2.5" />
      <path d="M13.25 2.75 6 10M7.25 11.25l-2.5-2.5M5.5 10.5 3 13" />
    </svg>
  );
}

function LegoIcon() {
  return (
    <svg viewBox="0 0 16 16" {...stroke}>
      <rect x="1.75" y="7" width="12.5" height="6.25" rx="1" />
      <path d="M4 7V5.25h3V7M9 7V5.25h3V7" />
    </svg>
  );
}

function MeepleIcon() {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor">
      <path d={MEEPLE_PATH} />
    </svg>
  );
}

function MusicIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor">
      <ellipse cx="4.6" cy="12.1" rx="2.35" ry="1.75" transform="rotate(-20 4.6 12.1)" />
      <ellipse cx="11.6" cy="10.6" rx="2.35" ry="1.75" transform="rotate(-20 11.6 10.6)" />
      <path d="M6.2 11.8V4.1l7-1.5v7.8" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6.2 4.1l7-1.5v2.1l-7 1.5z" />
    </svg>
  );
}

export const LENS_ICONS = {
  default: DefaultIcon,
  rts: RtsIcon,
  lego: LegoIcon,
  boardgame: MeepleIcon,
  music: MusicIcon,
};
