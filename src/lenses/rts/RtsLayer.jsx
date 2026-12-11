import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isEmptyPageTarget, useDocumentHeight, useReducedMotion } from "../shared";
import { playAcknowledge } from "../audio";
import "./rts.css";

// A small colony squad on a page-sized layer. The layer itself ignores the
// pointer; only the units take clicks. Dragging across bare page draws a
// selection box, and a click or right-click on bare page with units selected
// marches them there. Touch: tap a unit to select it, tap bare page to march.

const SQUAD = [
  { kind: "ranger", coat: "#4f6a36" },
  { kind: "ranger", coat: "#4f6a36" },
  { kind: "soldier", coat: "#4b5b6c" },
  { kind: "ranger", coat: "#4f6a36" },
  { kind: "soldier", coat: "#4b5b6c" },
  { kind: "sniper", coat: "#6f3a35" },
];

const PATROL_SPEED = 22;
const MIN_MARCH_SPEED = 90;
const SPACING = 22;

const RESOURCES = [
  { id: "wood", label: "Wood", start: 412, step: 4, Icon: WoodIcon },
  { id: "stone", label: "Stone", start: 186, step: 2, Icon: StoneIcon },
  { id: "gold", label: "Gold", start: 1250, step: 5, Icon: GoldIcon },
  { id: "coffee", label: "Coffee", start: 37, step: 1, Icon: CoffeeIcon },
];

function rand(min, max) {
  return min + Math.random() * (max - min);
}

export default function RtsLayer() {
  const reduced = useReducedMotion();
  const height = useDocumentHeight();
  const layerRef = useRef(null);
  const unitEls = useRef([]);
  const units = useRef(null);
  const drag = useRef(null);
  const reducedRef = useRef(reduced);
  const [box, setBox] = useState(null);
  const [orders, setOrders] = useState([]);
  const [stock, setStock] = useState(() => RESOURCES.map((r) => r.start));

  reducedRef.current = reduced;

  if (!units.current) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const narrow = vw < 768;
    const cx = narrow ? vw * 0.5 : vw * 0.3;
    // Muster below the hero text when it's on screen, clear of the switcher
    const heroText = document.querySelector('[data-section="hero"] p');
    const textBottom = heroText ? heroText.getBoundingClientRect().bottom : 0;
    const cy = window.scrollY + Math.min(Math.max(vh * 0.78, textBottom + 56), vh - 110);
    units.current = SQUAD.map((member, i) => {
      const x = cx + ((i % 3) - 1) * 46 + rand(-10, 10);
      const y = cy + (Math.floor(i / 3) - 0.5) * 34 + rand(-6, 6);
      return { ...member, x, y, homeX: x, homeY: y, tx: null, ty: null, speed: PATROL_SPEED, wait: rand(0.4, 2.5), face: i % 2 ? -1 : 1, selected: false };
    });
  }

  // Movement loop: units walk toward a target, then idle and pick a new
  // patrol point near home. With reduced motion they only move when ordered.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const width = layerRef.current?.clientWidth ?? window.innerWidth;
      const pageHeight = layerRef.current?.clientHeight ?? window.innerHeight;
      units.current.forEach((u, i) => {
        if (u.tx === null) {
          u.wait -= dt;
          if (u.wait <= 0 && !reducedRef.current) {
            const angle = rand(0, Math.PI * 2);
            const r = rand(24, 80);
            u.tx = Math.min(width - 14, Math.max(14, u.homeX + Math.cos(angle) * r));
            u.ty = Math.min(pageHeight - 8, Math.max(28, u.homeY + Math.sin(angle) * r * 0.6));
            u.speed = PATROL_SPEED * rand(0.8, 1.2);
          }
        }
        if (u.tx !== null) {
          const dx = u.tx - u.x;
          const dy = u.ty - u.y;
          const dist = Math.hypot(dx, dy);
          const stepLen = u.speed * dt;
          if (dist <= stepLen) {
            u.x = u.tx;
            u.y = u.ty;
            u.tx = u.ty = null;
            u.wait = rand(1.2, 4);
          } else {
            u.x += (dx / dist) * stepLen;
            u.y += (dy / dist) * stepLen;
            if (Math.abs(dx) > 0.5) u.face = dx < 0 ? -1 : 1;
          }
        }
        const el = unitEls.current[i];
        if (!el) return;
        el.style.translate = `${u.x}px ${u.y}px`;
        el.style.zIndex = String(Math.round(u.y));
        el.classList.toggle("is-walking", u.tx !== null);
        el.firstChild.style.scale = `${u.face} 1`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setStock((s) => s.map((value, i) => value + RESOURCES[i].step));
    }, 1800);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const anySelected = () => units.current.some((u) => u.selected);

    function paintSelection() {
      units.current.forEach((u, i) => unitEls.current[i]?.classList.toggle("is-selected", u.selected));
    }

    function march(x, y) {
      const squad = units.current.filter((u) => u.selected);
      if (!squad.length) return;
      const cols = Math.ceil(Math.sqrt(squad.length));
      const rows = Math.ceil(squad.length / cols);
      squad.forEach((u, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        u.tx = x + (col - (cols - 1) / 2) * SPACING;
        u.ty = y + (row - (rows - 1) / 2) * SPACING * 1.2;
        u.homeX = u.tx;
        u.homeY = u.ty;
        const dist = Math.hypot(u.tx - u.x, u.ty - u.y);
        u.speed = Math.max(MIN_MARCH_SPEED, dist / 2.5);
        u.wait = rand(2.5, 5);
      });
      const order = { id: performance.now() + Math.random(), x, y };
      setOrders((list) => [...list, order]);
      setTimeout(() => setOrders((list) => list.filter((o) => o !== order)), 1100);
      playAcknowledge();
    }

    function onPointerDown(e) {
      if (e.button !== 0 || !e.isPrimary) return;
      if (!isEmptyPageTarget(e.target)) return;
      const mouse = e.pointerType !== "touch";
      if (mouse) e.preventDefault();
      drag.current = { id: e.pointerId, x: e.pageX, y: e.pageY, mouse, moved: false, additive: e.shiftKey };
    }

    function onPointerMove(e) {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      const dist = Math.hypot(e.pageX - d.x, e.pageY - d.y);
      if (!d.mouse) {
        if (dist > 10) drag.current = null;
        return;
      }
      if (dist > 5) d.moved = true;
      if (d.moved) {
        setBox({
          left: Math.min(d.x, e.pageX),
          top: Math.min(d.y, e.pageY),
          width: Math.abs(e.pageX - d.x),
          height: Math.abs(e.pageY - d.y),
        });
      }
    }

    function onPointerUp(e) {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      drag.current = null;
      setBox(null);
      if (!d.moved) {
        if (anySelected()) march(e.pageX, e.pageY);
        return;
      }
      const left = Math.min(d.x, e.pageX);
      const right = Math.max(d.x, e.pageX);
      const top = Math.min(d.y, e.pageY);
      const bottom = Math.max(d.y, e.pageY);
      units.current.forEach((u) => {
        const inside = u.x >= left - 6 && u.x <= right + 6 && u.y - 10 >= top - 12 && u.y - 10 <= bottom + 12;
        u.selected = d.additive ? u.selected || inside : inside;
      });
      paintSelection();
    }

    function onPointerCancel() {
      drag.current = null;
      setBox(null);
    }

    function onContextMenu(e) {
      if (!anySelected() || !isEmptyPageTarget(e.target)) return;
      e.preventDefault();
      march(e.pageX, e.pageY);
    }

    function onKeyDown(e) {
      if (e.key !== "Escape" || !anySelected() || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      units.current.forEach((u) => (u.selected = false));
      paintSelection();
    }

    function onUnitDown(e) {
      const el = e.target.closest(".rts-unit");
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      const i = unitEls.current.indexOf(el);
      if (i < 0) return;
      const u = units.current[i];
      if (e.shiftKey) u.selected = !u.selected;
      else units.current.forEach((other) => (other.selected = other === u));
      paintSelection();
    }

    const layer = layerRef.current;
    layer.addEventListener("pointerdown", onUnitDown);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    document.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      layer.removeEventListener("pointerdown", onUnitDown);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      document.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);

  return createPortal(
    <>
      <div ref={layerRef} className="rts-layer" style={{ height }} aria-hidden="true">
        {units.current.map((u, i) => (
          <div key={i} ref={(el) => (unitEls.current[i] = el)} className={`rts-unit rts-unit--${u.kind}`} title={u.kind[0].toUpperCase() + u.kind.slice(1)}>
            <Unit coat={u.coat} kind={u.kind} />
          </div>
        ))}
        {box && <div className="rts-box" style={box} />}
        {orders.map((o) => (
          <MoveChevron key={o.id} x={o.x} y={o.y} />
        ))}
      </div>
      <div className="rts-hud" aria-hidden="true" data-lens-ui>
        {RESOURCES.map(({ id, label, Icon }, i) => (
          <span key={id} className="rts-res" title={label}>
            <Icon />
            <span className="rts-res-label">{label}</span>
            <b>{stock[i].toLocaleString("en-US")}</b>
          </span>
        ))}
      </div>
    </>,
    document.body
  );
}

function Unit({ coat, kind }) {
  return (
    <svg className="rts-unit-art" viewBox="-11 -28 22 32" width="22" height="32">
      <ellipse className="rts-ring" cx="0" cy="0" rx="9.5" ry="3.6" />
      <ellipse cx="0" cy="0.4" rx="6" ry="2" fill="rgb(0 0 0 / 0.28)" />
      <g className="rts-hp">
        <rect x="-7" y="-27" width="14" height="2.4" rx="0.6" fill="#16180f" />
        <rect x="-6.4" y="-26.4" width={kind === "sniper" ? 9 : 12.8} height="1.2" fill="#4ade80" />
      </g>
      <g className="rts-body" stroke="#1b1d14" strokeWidth="0.7" strokeLinejoin="round">
        <path className="rts-leg rts-leg--a" d="M-2 -7.5 L-2.4 -0.4" stroke="#2b2a22" strokeWidth="2.1" strokeLinecap="round" />
        <path className="rts-leg rts-leg--b" d="M2 -7.5 L2.4 -0.4" stroke="#2b2a22" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M3.4 -15.6 L7.6 -4.2" stroke="#3a2818" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="-4.2" y="-14.6" width="8.4" height="8.6" rx="2.2" fill={coat} />
        <path d="M-4 -9.6 H4" stroke="#c9963f" strokeWidth="1.1" />
        <circle cx="0" cy="-17" r="2.7" fill="#e3b98f" />
        {kind === "ranger" ? (
          <path d="M-3.4 -16.4 C-3.6 -20.8 3.6 -20.8 3.4 -16.4 L2.4 -18.2 L-2.4 -18.2 Z" fill="#3d5229" />
        ) : (
          <>
            <ellipse cx="0" cy="-19.1" rx="4.6" ry="1.15" fill="#26251f" />
            <rect x="-2.7" y="-22.6" width="5.4" height="3.6" rx="0.8" fill="#26251f" />
            <path d="M-2.7 -19.9 H2.7" stroke="#c9963f" strokeWidth="0.9" />
          </>
        )}
      </g>
    </svg>
  );
}

function MoveChevron({ x, y }) {
  return (
    <div className="rts-order" style={{ left: x, top: y }}>
      <svg viewBox="-20 -20 40 40" width="40" height="40">
        <ellipse className="rts-order-ring" cx="0" cy="6" rx="15" ry="5.5" />
        <path className="rts-order-chevron" d="M-7 -9 L0 -2 L7 -9 M-7 -3 L0 4 L7 -3" />
      </svg>
    </div>
  );
}

function WoodIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14">
      <rect x="1.5" y="5" width="11" height="6" rx="1.5" fill="#8a5a2b" />
      <ellipse cx="12.5" cy="8" rx="2" ry="3" fill="#c79356" stroke="#8a5a2b" />
      <ellipse cx="12.5" cy="8" rx="0.8" ry="1.3" fill="#8a5a2b" />
    </svg>
  );
}

function StoneIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14">
      <path d="M2 11.5 4.5 5 9 3.5l4.5 3 .5 5-4 2H5Z" fill="#9a978c" stroke="#5f5c53" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M4.5 5 7 8.5l6.5-2M7 8.5 6 13.5" fill="none" stroke="#5f5c53" strokeWidth="0.7" />
    </svg>
  );
}

function GoldIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14">
      <circle cx="8" cy="8" r="5.6" fill="#e0a43a" stroke="#9a6b1f" />
      <circle cx="8" cy="8" r="3.4" fill="none" stroke="#9a6b1f" strokeWidth="0.8" />
    </svg>
  );
}

function CoffeeIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" strokeLinecap="round">
      <path d="M3 7h8v3.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z" fill="#b7835a" stroke="#6b4428" />
      <path d="M11 8h1.2a1.6 1.6 0 0 1 0 3.2H11" stroke="#6b4428" />
      <path d="M5.5 5c0-1 1-1 1-2M8.5 5c0-1 1-1 1-2" stroke="currentColor" strokeWidth="0.9" opacity="0.6" />
    </svg>
  );
}
