"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchProducts, type ProductQuery } from "@/lib/api";
import type { Product } from "@/lib/types";

type State = { status: "loading" } | { status: "error" } | { status: "ready"; products: Product[] };

/** Loads products from the mock service with loading / error / retry states. */
export function useProducts(query: ProductQuery) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    fetchProducts(query)
      .then((products) => !cancelled && setState({ status: "ready", products }))
      .catch(() => !cancelled && setState({ status: "error" }));
    return () => {
      cancelled = true;
    };
  }, [query, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { state, retry };
}
