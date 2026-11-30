import taxonomy from "@/data/taxonomy.json";
import type { Localized } from "./types";

/**
 * The store's category tree, generated from the client's tree (kategoriis_xe.xlsx)
 * by the import tooling. 12 top-level categories, up to three levels deep.
 */
export type CategoryNode = {
  id: string;
  parent: string | null;
  level: number;
  name: Localized;
  path: Localized;
};

export const NODES = taxonomy.nodes as CategoryNode[];
const BY_ID = new Map(NODES.map((n) => [n.id, n]));

export function getNode(id: string): CategoryNode | undefined {
  return BY_ID.get(id);
}

/** The node and every parent above it, top first. */
export function ancestors(id: string): CategoryNode[] {
  const chain: CategoryNode[] = [];
  for (let n = BY_ID.get(id); n; n = n.parent ? BY_ID.get(n.parent) : undefined) chain.unshift(n);
  return chain;
}

/** Top-level category id for any node. */
export function topOf(id: string): string {
  return ancestors(id)[0]?.id ?? id;
}

/** True when `id` is `parentId` or sits anywhere below it. */
export function isUnder(id: string, parentId: string): boolean {
  return ancestors(id).some((n) => n.id === parentId);
}

export function childrenOf(id: string | null): CategoryNode[] {
  return NODES.filter((n) => n.parent === id);
}
