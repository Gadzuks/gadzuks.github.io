import { lazy, Suspense } from "react";
import { LENSES } from "./registry";
import "./lenses.css";

const LAYERS = Object.fromEntries(
  LENSES.filter((lens) => lens.load).map((lens) => [lens.id, lazy(lens.load)])
);

// Mounts the active lens's interactive layer (units, pieces, notes...).
// Its page styling comes from the same module's CSS.
export default function LensLayer({ lens }) {
  const Layer = LAYERS[lens];
  if (!Layer) return null;
  return (
    <Suspense fallback={null}>
      <Layer key={lens} />
    </Suspense>
  );
}
