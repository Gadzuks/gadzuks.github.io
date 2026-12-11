// The lenses, in switcher order. Each lens is its own lazily loaded module
// (a layer component plus its CSS), so the default page loads none of them.
// To remove a lens, delete its folder and its entry here.
//
// A lens's CSS is scoped under html[data-lens="<id>"], set only after the
// module has loaded, so a lens never paints half-styled.

export const DEFAULT_LENS = "default";

export const LENSES = [
  { id: DEFAULT_LENS, label: "Default" },
];

export function findLens(id) {
  return LENSES.find((lens) => lens.id === id);
}
