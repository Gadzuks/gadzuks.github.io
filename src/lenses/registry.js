// The lenses, in switcher order. Each lens is its own lazily loaded module
// (a layer component plus its CSS), so the default page loads none of them.
// To remove a lens, delete its folder and its entry here.
//
// A lens's CSS is scoped under html[data-lens="<id>"], set only after the
// module has loaded, so a lens never paints half-styled.

export const DEFAULT_LENS = "default";

export const LENSES = [
  { id: DEFAULT_LENS, label: "Default" },
  {
    id: "rts",
    label: "RTS",
    hint: "They Are Billions",
    load: () => import("./rts/RtsLayer"),
    fonts: "family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600",
  },
  {
    id: "lego",
    label: "LEGO",
    load: () => import("./lego/LegoLayer"),
  },
  {
    id: "boardgame",
    label: "Board game",
    load: () => import("./boardgame/BoardLayer"),
    fonts: "family=Bitter:wght@400;600;700",
  },
  {
    id: "music",
    label: "Music notation",
    load: () => import("./music/MusicLayer"),
    fonts: "family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Noto+Music",
  },
];

export function findLens(id) {
  return LENSES.find((lens) => lens.id === id);
}
