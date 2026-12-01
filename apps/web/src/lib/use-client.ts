"use client";

import { useSyncExternalStore } from "react";
import { useBasket } from "@/store/basket";

const noopSubscribe = () => () => {};

/** true in the browser after hydration, false during SSR and the hydration pass. */
export function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** true once the persisted basket has been loaded from localStorage. */
export function useBasketHydrated() {
  // `persist` only exists in the browser (no storage on the server).
  return useSyncExternalStore(
    (cb) => useBasket.persist?.onFinishHydration(cb) ?? (() => {}),
    () => useBasket.persist?.hasHydrated() ?? false,
    () => false,
  );
}

/** Today's date in Sri Lanka as YYYY-MM-DD, for date input min values. */
export function colomboToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
}
