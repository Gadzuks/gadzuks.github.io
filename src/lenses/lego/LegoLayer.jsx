import { useEffect } from "react";
import { playBrickSnap } from "../audio";
import "./lego.css";

const PRESSABLE = [
  "a",
  "button",
  "#recent-work .group",
  '[data-section="case-studies"] .divide-y > a',
  '[data-section="experience"] .divide-y > div',
  '[data-build="carry"]',
].join(", ");

// The LEGO look is all CSS; this layer adds the snap of a brick seating as
// the lens comes on and whenever a brick (card, button, photo) is pressed.
export default function LegoLayer() {
  useEffect(() => {
    playBrickSnap();
    const onPointerDown = (e) => {
      if (!(e.target instanceof Element) || e.target.closest("[data-lens-ui]")) return;
      if (e.target.closest(PRESSABLE)) playBrickSnap();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);
  return null;
}
