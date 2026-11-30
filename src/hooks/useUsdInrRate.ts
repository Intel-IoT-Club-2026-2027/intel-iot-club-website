"use client";

import { useState, useEffect } from "react";

/**
 * Benchmark fallback exchange rate based on current mid-market pricing.
 * 1 USD = 92.95 INR
 */
export const DEFAULT_USD_TO_INR_RATE = 92.95;

const CACHE_KEY = "intel_iot_usd_inr_daily_rate";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24-hour daily cache window

interface CachedRate {
  rate: number;
  timestamp: number;
  dateStr: string;
}

/**
 * Hook to retrieve and cache the daily live USD to INR exchange rate.
 * Checks daily market rates via open.er-api.com with 24-hour localStorage caching
 * and graceful fallback to DEFAULT_USD_TO_INR_RATE if offline.
 */
export function useUsdInrRate(): {
  rate: number;
  isLive: boolean;
  lastUpdated: string | null;
} {
  const [rate, setRate] = useState<number>(DEFAULT_USD_TO_INR_RATE);
  const [isLive, setIsLive] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadDailyRate() {
      // 1. Try reading recent cached rate from localStorage
      try {
        const cachedRaw = localStorage.getItem(CACHE_KEY);
        if (cachedRaw) {
          const parsed: CachedRate = JSON.parse(cachedRaw);
          const age = Date.now() - parsed.timestamp;
          if (age < CACHE_TTL_MS && typeof parsed.rate === "number" && parsed.rate > 0) {
            if (isMounted) {
              setRate(parsed.rate);
              setIsLive(true);
              setLastUpdated(parsed.dateStr);
            }
            return;
          }
        }
      } catch {
        // Ignore localStorage access issues in restrictive sandboxes
      }

      // 2. Fetch live daily market rate
      try {
        const response = await fetch("https://open.er-api.com/v6/latest/USD", {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          throw new Error(`HTTP error ${response.status}`);
        }
        const data = await response.json();
        const liveInr = data?.rates?.INR;

        if (typeof liveInr === "number" && liveInr > 50 && liveInr < 200) {
          const roundedRate = Math.round(liveInr * 100) / 100;
          const todayStr = new Date().toISOString().split("T")[0];

          if (isMounted) {
            setRate(roundedRate);
            setIsLive(true);
            setLastUpdated(todayStr);
          }

          try {
            const cacheData: CachedRate = {
              rate: roundedRate,
              timestamp: Date.now(),
              dateStr: todayStr,
            };
            localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
          } catch {
            // Ignore cache write failures
          }
        }
      } catch {
        // Network offline or API unavailable; gracefully uses DEFAULT_USD_TO_INR_RATE
      }
    }

    loadDailyRate();

    return () => {
      isMounted = false;
    };
  }, []);

  return { rate, isLive, lastUpdated };
}
