"use client";

import { useCallback, useEffect, useState } from "react";

export const AUTH_RATE_LIMIT_COOLDOWN_SECONDS = 60;

/**
 * Add a local retry pause after Supabase Auth signals rate limiting.
 * Supabase's server-side limit may last longer, so the UI message says "at
 * least" 60 seconds and allows the server to enforce any remaining cooldown.
 */
export function useAuthRateLimitCooldown() {
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setCooldownSeconds((remaining) => Math.max(0, remaining - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  const startCooldown = useCallback(() => {
    setCooldownSeconds(AUTH_RATE_LIMIT_COOLDOWN_SECONDS);
  }, []);

  return {
    cooldownSeconds,
    isCoolingDown: cooldownSeconds > 0,
    startCooldown,
  };
}
