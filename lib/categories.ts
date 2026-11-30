import type { Category } from "./types";
import { childrenOf, getNode, topOf } from "./taxonomy";

export const unsplash = (id: string, w = 800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

/** Look of each top-level tile: photo and Alfama pastel tint. Names come from the taxonomy. */
const LOOK: Record<string, { image: string; tint: string }> = {
  computers: { image: "1498049794561-7780e7231661", tint: "bg-sky-50" },
  "phones-gadgets": { image: "1511707171634-5f897ff02aa9", tint: "bg-rose-50" },
  "tv-audio-video": { image: "1593359677879-a4bb92f829d1", tint: "bg-sky" },
  appliances: { image: "1556911220-bff31c812dba", tint: "bg-paper-2" },
  gaming: { image: "1606813907291-d86efa9b94db", tint: "bg-ochre-50" },
  "home-interior": { image: "1586023492125-27b2c045efd7", tint: "bg-rose" },
  "beauty-care": { image: "1522335789203-aabd1fc54bc9", tint: "bg-rose-50" },
  "office-workspace": { image: "1497366216548-37526070297c", tint: "bg-paper-2" },
  "sports-leisure": { image: "1517649763962-0c623066013b", tint: "bg-mint-50" },
  music: { image: "1511379938547-c1f69419868d", tint: "bg-ochre" },
  kids: { image: "1558060370-d644479cb6f7", tint: "bg-ochre-50" },
  "kids-gifts": { image: "1513885535751-8b9238bd345a", tint: "bg-mint" },
};

export const CATEGORIES: Category[] = childrenOf(null).map((n) => ({
  id: n.id,
  name: n.name,
  tagline: {
    ka: childrenOf(n.id).slice(0, 3).map((c) => c.name.ka).join(", "),
    en: childrenOf(n.id).slice(0, 3).map((c) => c.name.en).join(", "),
  },
  image: unsplash(LOOK[n.id]?.image ?? "1441986300917-64674bd600d8", 600),
  tint: LOOK[n.id]?.tint ?? "bg-paper-2",
}));

/** Top-level category for any node id (falls back to the first category). */
export function getCategory(id: string): Category {
  const top = topOf(id);
  return CATEGORIES.find((c) => c.id === top) ?? CATEGORIES[0];
}

/** The product's own (deepest) category name, e.g. "სმარტფონები". */
export function categoryName(id: string) {
  return getNode(id)?.name ?? getCategory(id).name;
}
