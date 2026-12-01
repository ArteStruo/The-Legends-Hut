"use client";

import { useEffect } from "react";
import { useBasket } from "@/store/basket";

export function BasketHydrator() {
  useEffect(() => {
    void useBasket.persist.rehydrate();
  }, []);
  return null;
}
