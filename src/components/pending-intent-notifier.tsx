"use client";

import { useEffect, useRef } from "react";
import { useAppToast } from "@/components/toast-provider";
import { fetchTransactions } from "@/lib/api";

const POLL_MS = 12000;

export function PendingIntentNotifier() {
  const toast = useAppToast();
  const lastPendingCount = useRef<number | null>(null);
  const hasToasted = useRef(false);

  useEffect(() => {
    const poll = async () => {
      try {
        const list = await fetchTransactions({ status: "pending", limit: 100 });
        const count = list.length;
        const prev = lastPendingCount.current;
        lastPendingCount.current = count;
        if (count > 0 && (prev === null || prev === 0) && !hasToasted.current) {
          hasToasted.current = true;
          toast(
            "New payment request pending",
            "A payment intent is waiting for approval."
          );
        }
        if (count === 0) hasToasted.current = false;
      } catch {
        // ignore
      }
    };

    const interval = setInterval(poll, POLL_MS);
    poll();
    return () => clearInterval(interval);
  }, [toast]);

  return null;
}
