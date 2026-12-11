import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MEEPLE_PATH } from "../icons";
import { useDocumentHeight, useReducedMotion } from "../shared";
import { playDieRoll, playWoodClack } from "../audio";
import "./boardgame.css";

// Wooden pieces set out beside each section heading, where the page is
// empty. Each can be picked up and dropped anywhere on the page.
const SETUP = [
  [
    { type: "meeple", color: "#b9532f", shade: "#7c3219" },
    { type: "meeple", color: "#24365c", shade: "#121d36" },
    { type: "cube", color: "#8b5a2b", shade: "#5c3a1a" },
  ],
  [
    { type: "meeple", color: "#2f5d3a", shade: "#1a3822" },
    { type: "cube", color: "#8d8a82", shade: "#5c5a54" },
    { type: "cube", color: "#b9532f", shade: "#7c3219" },
  ],
  [
    { type: "meeple", color: "#c99224", shade: "#8a6114" },
    { type: "cube", color: "#c99224", shade: "#8a6114" },
  ],
  [{ type: "meeple", color: "#efe2c4", shade: "#b49f74" }],
];

const SIZE = { meeple: 32, cube: 17 };

function layoutPieces() {
  // Section headings get pieces lined up from the right edge of the board;
  // the footer's sit just after "Let's Connect!", clear of the links
  const anchors = [
    ...[...document.querySelectorAll('section h2[data-build="box"]')].map((el) => ({ el, from: "right" })),
    { el: document.querySelector('footer h2[data-build="write"]'), from: "after" },
  ];
  const pieces = [];
  anchors.forEach(({ el, from }, a) => {
    if (!el || !SETUP[a]) return;
    const rect = el.getBoundingClientRect();
    const frame = el.closest("section, footer");
    const frameRect = frame.getBoundingClientRect();
    const right = frameRect.right - parseFloat(getComputedStyle(frame).paddingRight);
    const dir = from === "right" ? -1 : 1;
    let x = from === "right" ? right - 18 : rect.right + 30;
    SETUP[a].forEach((piece, i) => {
      const jitter = (i % 2 ? 1 : -1) * 3;
      const y = rect.bottom + window.scrollY - (from === "after" ? 8 : 0) + jitter;
      pieces.push({ ...piece, id: `${a}-${i}`, x, y, tilt: (Math.random() - 0.5) * 14 });
      x += dir * (SIZE[piece.type] + 14);
    });
  });
  return pieces;
}

export default function BoardLayer() {
  const height = useDocumentHeight();
  const [pieces, setPieces] = useState([]);
  const held = useRef(null);
  const zTop = useRef(10);

  useLayoutEffect(() => {
    setPieces(layoutPieces());
  }, []);

  useEffect(() => {
    playWoodClack("drop");
  }, []);

  function onPointerDown(e, piece) {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    zTop.current += 1;
    el.style.zIndex = String(zTop.current);
    el.classList.add("is-lifted");
    held.current = { id: piece.id, el, dx: e.pageX - piece.x, dy: e.pageY - piece.y, x: piece.x, y: piece.y };
    playWoodClack("pick");
  }

  function onPointerMove(e) {
    const h = held.current;
    if (!h) return;
    h.x = e.pageX - h.dx;
    h.y = e.pageY - h.dy;
    h.el.style.translate = `${h.x}px ${h.y}px`;
  }

  function onPointerUp() {
    const h = held.current;
    if (!h) return;
    held.current = null;
    h.el.classList.remove("is-lifted");
    setPieces((list) => list.map((p) => (p.id === h.id ? { ...p, x: h.x, y: h.y } : p)));
    playWoodClack("drop");
  }

  return createPortal(
    <>
      <div className="bg-layer" style={{ height }} aria-hidden="true">
        {pieces.map((piece) => (
          <div
            key={piece.id}
            data-lens-piece
            className={`bg-piece bg-piece--${piece.type}`}
            style={{ translate: `${piece.x}px ${piece.y}px`, "--piece": piece.color, "--piece-shade": piece.shade, "--tilt": `${piece.tilt}deg` }}
            onPointerDown={(e) => onPointerDown(e, piece)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {piece.type === "meeple" ? <MeepleArt /> : <CubeArt />}
          </div>
        ))}
      </div>
      <Die />
    </>,
    document.body
  );
}

function MeepleArt() {
  return (
    <svg viewBox="0 0 100 100" width={SIZE.meeple} height={SIZE.meeple}>
      <path d={MEEPLE_PATH} fill="var(--piece)" stroke="var(--piece-shade)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M38 40c6 3 18 3 24 0M33 64c10 4 24 4 34 0M41 20c3-6 15-6 18 0" fill="none" stroke="var(--piece-shade)" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />
      <path d="M44 12c-6 2-9 7-9 12" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function CubeArt() {
  return (
    <svg viewBox="0 0 24 24" width={SIZE.cube + 3} height={SIZE.cube + 3}>
      <path d="M12 2.5 21.5 7.2 12 12 2.5 7.2Z" fill="var(--piece)" />
      <path d="M12 2.5 21.5 7.2 12 12 2.5 7.2Z" fill="#fff" fillOpacity="0.28" />
      <path d="M2.5 7.2 12 12v10L2.5 17.3Z" fill="var(--piece)" />
      <path d="M21.5 7.2 12 12v10l9.5-4.7Z" fill="var(--piece-shade)" />
      <path d="M12 2.5 21.5 7.2v10.1L12 22 2.5 17.3V7.2Z M12 12v10M2.5 7.2 12 12l9.5-4.8" fill="none" stroke="var(--piece-shade)" strokeWidth="0.8" strokeLinejoin="round" />
    </svg>
  );
}

const PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Rotation that brings each face to the front
const FACING = {
  1: [0, 0],
  2: [0, -90],
  3: [-90, 0],
  4: [90, 0],
  5: [0, 90],
  6: [0, 180],
};

function Die() {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(() => 1 + Math.floor(Math.random() * 6));
  const [spins, setSpins] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [announced, setAnnounced] = useState("");
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  function roll() {
    const next = 1 + Math.floor(Math.random() * 6);
    setValue(next);
    setSpins((s) => s + 1 + Math.round(Math.random()));
    setRolling(true);
    playDieRoll();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRolling(false);
      setAnnounced(`Rolled a ${next}`);
    }, reduced ? 0 : 950);
  }

  const [rx, ry] = FACING[value];
  const turn = spins * 360;

  return (
    <>
      <button type="button" data-lens-ui className={`bg-die${rolling ? " is-rolling" : ""}`} onClick={roll} aria-label="Roll the die" title="Roll the die">
        <span className="bg-die-cube" style={{ transform: `rotateX(${rx + turn}deg) rotateY(${ry + turn}deg)` }} aria-hidden="true">
          {[1, 2, 3, 4, 5, 6].map((face) => (
            <span key={face} className="bg-die-face" data-face={face}>
              {Array.from({ length: 9 }, (_, cell) => (
                <span key={cell} className={PIPS[face].includes(cell) ? "bg-pip is-on" : "bg-pip"} />
              ))}
            </span>
          ))}
        </span>
      </button>
      <p className="sr-only" aria-live="polite">
        {announced}
      </p>
    </>
  );
}
