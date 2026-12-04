"use client";

import { useEffect, useRef, useState } from "react";
import { usePacific } from "@/components/pacific-state";

/**
 * One step of the story. When it crosses the middle of the screen it moves
 * the ocean to `state`, so the pinned drawing follows the paragraph you are
 * reading.
 */
export default function Beat({
  state,
  children,
  className = "",
}: {
  state: number;
  children: React.ReactNode;
  className?: string;
}) {
  const { setState } = usePacific();
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setActive(entry.isIntersecting);
        if (entry.isIntersecting) setState(state);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [state, setState]);

  return (
    <div ref={ref} data-active={active || undefined} className={`beat ${className}`}>
      {children}
    </div>
  );
}
