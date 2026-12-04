"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type LiveData, stateFromAnomaly } from "@/lib/live";

export type Source = "model" | "live";

type Ctx = {
  state: number;
  setState: (v: number) => void;
  cycling: boolean;
  toggleCycle: () => void;
  live: LiveData | null;
  liveStatus: "loading" | "ready" | "unavailable";
  source: Source;
  setSource: (s: Source) => void;
};

const PacificState = createContext<Ctx | null>(null);

export function usePacific(): Ctx {
  const ctx = useContext(PacificState);
  if (!ctx) throw new Error("usePacific must be used inside PacificStateProvider");
  return ctx;
}

export function PacificStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setRaw] = useState(0);
  const [cycling, setCycling] = useState(false);
  const [live, setLive] = useState<LiveData | null>(null);
  const [liveStatus, setLiveStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [source, setSourceRaw] = useState<Source>("model");
  const phase = useRef(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pacific")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: LiveData) => {
        if (cancelled) return;
        setLive(data);
        setLiveStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setLiveStatus("unavailable");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!cycling) return;
    phase.current = Math.asin(Math.max(-1, Math.min(1, state)));
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      phase.current += dt * 0.26;
      setRaw(Number(Math.sin(phase.current).toFixed(3)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // `state` only seeds the phase; depending on it would restart the loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycling]);

  const setState = useCallback((v: number) => {
    setCycling(false);
    setSourceRaw("model");
    setRaw(v);
  }, []);

  /** Switching to observations parks the model where reality currently sits. */
  const setSource = useCallback(
    (next: Source) => {
      setCycling(false);
      setSourceRaw(next);
      const anom = live?.weekly?.nino34;
      if (next === "live" && typeof anom === "number") setRaw(stateFromAnomaly(anom));
    },
    [live],
  );

  const value = useMemo(
    () => ({
      state,
      setState,
      cycling,
      toggleCycle: () => {
        setSourceRaw("model");
        setCycling((c) => !c);
      },
      live,
      liveStatus,
      source,
      setSource,
    }),
    [state, setState, cycling, live, liveStatus, source, setSource],
  );

  return <PacificState.Provider value={value}>{children}</PacificState.Provider>;
}
