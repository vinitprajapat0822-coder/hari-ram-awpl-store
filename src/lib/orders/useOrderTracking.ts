"use client";

import { useCallback, useEffect, useState } from "react";
import { getDemoOrderByCode } from "@/lib/orders/service";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { OrderRecord } from "@/types/order";

export type OrderTrackingLoadState = "loading" | "ready" | "missing" | "error";

function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL
    && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  );
}

/**
 * Customer-scoped tracking: Supabase Realtime with a polling safety net.
 * Local browser records stay explicitly DEMO-only when persistence is absent.
 */
export function useOrderTracking(orderCode: string | null) {
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [state, setState] = useState<OrderTrackingLoadState>("loading");

  const refresh = useCallback(async () => {
    if (!orderCode) {
      setOrder(null);
      setState("missing");
      return;
    }
    const localDemo = getDemoOrderByCode(orderCode);
    if (localDemo) {
      setOrder(localDemo);
      setState("ready");
      return;
    }
    if (!isSupabaseConfigured()) {
      setOrder(null);
      setState("missing");
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      const { data: authData, error: authError } = await supabase.auth.getSession();
      if (authError) throw authError;
      if (!authData.session) {
        setOrder(null);
        setState("missing");
        return;
      }
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*), stores(name, address), order_status_history(*)")
        .eq("order_code", orderCode)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        setOrder(null);
        setState("missing");
        return;
      }
      const raw = data as unknown as Record<string, unknown>;
      const relation = raw.stores as { name?: string; address?: string } | Array<{ name?: string; address?: string }> | null;
      const store = Array.isArray(relation) ? relation[0] : relation;
      setOrder({
        ...(raw as unknown as OrderRecord),
        store_name: store?.name ?? null,
        store_address: store?.address ?? null,
        mode: "persisted",
      });
      setState("ready");
    } catch {
      setState("error");
    }
  }, [orderCode]);

  useEffect(() => {
    let disposed = false;
    if (!orderCode) {
      void Promise.resolve().then(() => {
        if (!disposed) {
          setOrder(null);
          setState("missing");
        }
      });
      return () => { disposed = true; };
    }

    const safeRefresh = async () => {
      if (!disposed) await refresh();
    };
    void Promise.resolve().then(safeRefresh);
    const polling = window.setInterval(() => { void safeRefresh(); }, 15000);
    let cleanupRealtime: (() => void) | null = null;

    if (isSupabaseConfigured()) {
      try {
        const supabase = getSupabaseBrowserClient();
        const channel = supabase
          .channel("order-tracking-" + orderCode)
          .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "orders",
            filter: "order_code=eq." + orderCode,
          }, () => { void safeRefresh(); })
          .subscribe();
        cleanupRealtime = () => { void supabase.removeChannel(channel); };
      } catch {
        // Polling remains active when realtime cannot be established.
      }
    }

    return () => {
      disposed = true;
      window.clearInterval(polling);
      cleanupRealtime?.();
    };
  }, [orderCode, refresh]);

  return { order, state, refresh };
}
