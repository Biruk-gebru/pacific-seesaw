"use client";

import { useEffect, useRef } from "react";
import {
  NINO34_EAST,
  NINO34_WEST,
  convectionCentre,
  sst,
  sstColor,
  thermoclineDepth,
  upwelling,
  windStrength,
} from "@/lib/enso";
import { CLOUD, COOL, COOL_INK, DEEP, INK, LAND, PAPER, PAPER_RGB, WARM_INK } from "@/lib/palette";

type Props = {
  /** Target state: -1 La Nina, 0 neutral, +1 El Nino. */
  state: number;
};

export default function PacificCanvas({ state }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef(state);

  useEffect(() => {
    target.current = state;
  }, [state]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let skyTop = 0;
    let ySea = 0;
    let yBot = 0;
    let x0 = 0;
    let x1 = 0;
    let fs = 12;
    let face = "system-ui, sans-serif";

    function measure() {
      const r = canvas!.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      canvas!.width = Math.round(W * dpr);
      canvas!.height = Math.round(H * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      skyTop = H * 0.12;
      ySea = skyTop + (H - skyTop) * 0.32;
      yBot = H * 0.92;
      x0 = W * 0.075;
      x1 = W * 0.935;
      fs = Math.max(9.5, Math.min(13.5, W / 62));
      // ctx.font needs a resolved family; CSS variables do not work there.
      face = getComputedStyle(canvas!).fontFamily || face;
    }

    const ux = (u: number) => x0 + u * (x1 - x0);
    const depthY = (d: number) => ySea + (d / 260) * (yBot - ySea);
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

    const wind = Array.from({ length: 46 }, () => ({
      u: Math.random(),
      row: Math.floor(Math.random() * 3),
      p: Math.random(),
    }));
    const rain = Array.from({ length: 70 }, () => ({
      o: Math.random() * 2 - 1,
      y: Math.random(),
      s: 0.5 + Math.random() * 0.7,
    }));

    function text(
      s: string,
      x: number,
      y: number,
      color: string,
      align: CanvasTextAlign,
      size: number,
    ) {
      ctx!.font = `500 ${size}px ${face}`;
      ctx!.fillStyle = color;
      ctx!.textAlign = align;
      ctx!.textBaseline = "middle";
      ctx!.fillText(s, x, y);
    }

    function arrow(
      ax: number,
      ay: number,
      bx: number,
      by: number,
      color: string,
      width: number,
      head = 6,
    ) {
      ctx!.strokeStyle = color;
      ctx!.lineWidth = width;
      ctx!.lineCap = "round";
      ctx!.beginPath();
      ctx!.moveTo(ax, ay);
      ctx!.lineTo(bx, by);
      ctx!.stroke();
      const a = Math.atan2(by - ay, bx - ax);
      ctx!.beginPath();
      ctx!.moveTo(bx, by);
      ctx!.lineTo(bx - head * Math.cos(a - 0.42), by - head * Math.sin(a - 0.42));
      ctx!.lineTo(bx - head * Math.cos(a + 0.42), by - head * Math.sin(a + 0.42));
      ctx!.closePath();
      ctx!.fillStyle = color;
      ctx!.fill();
    }

    let cur = target.current;
    let last = 0;
    let raf = 0;
    let visible = true;

    function draw(time: number) {
      const c = ctx!;
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016;
      last = time;
      if (!visible) {
        raf = requestAnimationFrame(draw);
        return;
      }
      cur += (target.current - cur) * (reduce ? 1 : Math.min(1, dt * 3.2));
      const e = cur;
      const t = time / 1000;

      c.clearRect(0, 0, W, H);

      const sky = c.createLinearGradient(0, 0, 0, ySea);
      sky.addColorStop(0, PAPER);
      sky.addColorStop(0.55, "#f3f0dc");
      sky.addColorStop(1, "#dde8e2");
      c.fillStyle = sky;
      c.fillRect(0, 0, W, ySea + 2);

      c.fillStyle = DEEP;
      c.fillRect(0, ySea, W, yBot - ySea);

      // Warm surface layer, drawn column by column from the SST profile.
      const step = 3;
      for (let x = x0; x < x1; x += step) {
        const u = (x - x0) / (x1 - x0);
        c.fillStyle = sstColor(sst(u, e));
        c.fillRect(x, ySea, step + 0.6, depthY(thermoclineDepth(u, e)) - ySea);
      }
      const shade = c.createLinearGradient(0, ySea, 0, yBot);
      shade.addColorStop(0, "rgba(28,46,54,0)");
      shade.addColorStop(0.55, "rgba(28,46,54,0.44)");
      shade.addColorStop(1, "rgba(28,46,54,0.82)");
      c.fillStyle = shade;
      c.fillRect(x0, ySea, x1 - x0, yBot - ySea);

      // Thermocline.
      c.beginPath();
      for (let x = x0; x <= x1; x += 4) {
        const u = (x - x0) / (x1 - x0);
        const y = depthY(thermoclineDepth(u, e));
        if (x === x0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = `rgba(${PAPER_RGB},0.95)`;
      c.lineWidth = 2;
      c.setLineDash([]);
      c.stroke();
      text(
        "thermocline",
        ux(0.5),
        depthY(thermoclineDepth(0.5, e)) + fs + 4,
        `rgba(${PAPER_RGB},0.8)`,
        "center",
        fs * 0.84,
      );

      c.setLineDash([2, 5]);
      c.strokeStyle = `rgba(${PAPER_RGB},0.22)`;
      c.lineWidth = 1;
      for (const d of [100, 200]) {
        c.beginPath();
        c.moveTo(x0, depthY(d));
        c.lineTo(x1, depthY(d));
        c.stroke();
        text(`${d} m`, x0 + 5, depthY(d) - fs * 0.8, `rgba(${PAPER_RGB},0.6)`, "left", fs * 0.78);
      }
      c.setLineDash([]);

      // Upwelling off the South American coast.
      const up = upwelling(e);
      if (up > 0.04) {
        c.globalAlpha = Math.min(1, up * 1.7);
        for (let k = 0; k < 3; k++) {
          const x = ux(0.8 + k * 0.045);
          arrow(x, depthY(190 - k * 20), x - W * 0.012, ySea + 14, COOL, 1.8);
        }
        text(
          "cold water rising",
          ux(0.86),
          ySea + (yBot - ySea) * 0.62,
          COOL,
          "center",
          fs * 0.84,
        );
        c.globalAlpha = 1;
      }

      // Sea surface, tilted by the wind.
      const tilt = 0.55 - 0.45 * e;
      c.beginPath();
      for (let x = x0; x <= x1; x += 3) {
        const u = (x - x0) / (x1 - x0);
        const y =
          ySea - (0.5 - u) * H * 0.026 * tilt + Math.sin(u * 26 + (reduce ? 0 : t * 1.6)) * 1.4;
        if (x === x0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = `rgba(${INK},0.92)`;
      c.lineWidth = 2;
      c.stroke();

      // Trade winds.
      const ws = windStrength(e);
      const rows = [ySea - H * 0.05, ySea - H * 0.085, ySea - H * 0.12];
      c.globalAlpha = Math.min(1, Math.abs(ws) * 1.15 + 0.12);
      for (const p of wind) {
        if (!reduce) p.u -= ws * 0.0022;
        if (p.u < -0.06) p.u = 1.06;
        if (p.u > 1.06) p.u = -0.06;
        const x = ux(p.u);
        const y = rows[p.row] + Math.sin(p.p * 6.28 + t) * 2;
        const len = W * 0.022 * Math.min(1.1, Math.abs(ws) + 0.18);
        arrow(x, y, x + (ws >= 0 ? -1 : 1) * len, y, ws >= 0 ? `rgba(${INK},0.9)` : WARM_INK, 1.6, 5);
      }
      c.globalAlpha = 1;
      text(
        ws > 0.55
          ? "strong trade winds"
          : ws > 0.25
            ? "trade winds"
            : ws > 0.02
              ? "weak trade winds"
              : "winds reversed",
        // East of anywhere the cloud can travel, so the two never overlap.
        ux(0.74),
        rows[2] - fs * 1.6,
        ws > 0.02 ? `rgba(${INK},0.78)` : WARM_INK,
        "center",
        fs * 0.88,
      );

      // Convection: cloud, rain, and the Walker cell around it.
      const cu = convectionCentre(e);
      const cx = ux(cu);
      const cw = W * 0.085;
      const cloudY = skyTop + (ySea - skyTop) * 0.3;
      c.fillStyle = CLOUD;
      for (const [dx, dy, r] of [
        [-0.62, 0, 0.46],
        [0, -0.3, 0.62],
        [0.62, 0.04, 0.44],
        [-0.28, 0.22, 0.4],
        [0.3, 0.24, 0.4],
      ]) {
        c.beginPath();
        c.ellipse(cx + dx * cw, cloudY + dy * cw * 0.5, cw * r, cw * r * 0.62, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 0.5;
      c.strokeStyle = COOL_INK;
      c.lineWidth = 1.4;
      for (const p of rain) {
        if (!reduce) p.y += 0.006 * p.s;
        if (p.y > 1) p.y -= 1;
        const x = cx + p.o * cw * 0.85;
        const y = cloudY + cw * 0.4 + p.y * (ySea - cloudY - cw * 0.4);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - 1.5, y + fs * 0.8);
        c.stroke();
      }
      c.globalAlpha = 1;
      text("rising air, heavy rain", cx, cloudY - cw * 0.58, `rgba(${INK},0.9)`, "center", fs * 0.88);

      const topY = skyTop + 10;
      c.globalAlpha = 0.5;
      arrow(cx, cloudY - cw * 0.72, cx, topY + 4, `rgba(${INK},0.75)`, 1.5);
      for (const [at, weight] of [
        [0.955, clamp01(0.85 - 1.1 * e)],
        [0.055, clamp01(1.15 * e - 0.2)],
      ]) {
        if (weight < 0.04) continue;
        c.globalAlpha = 0.5 * weight;
        const sx = ux(at);
        const side = at > cu ? 1 : -1;
        arrow(cx + side * cw * 0.45, topY, sx - side * 4, topY, `rgba(${INK},0.75)`, 1.5);
        arrow(sx, topY + 4, sx, ySea - H * 0.155, `rgba(${INK},0.75)`, 1.5);
      }
      c.globalAlpha = 1;

      const dryEast = e > 0.25 ? (e - 0.25) / 0.75 : 0;
      const dryWest = e < -0.25 ? (-e - 0.25) / 0.75 : 0;
      if (dryEast > 0.02) {
        c.globalAlpha = Math.min(1, dryEast);
        text("sinking air, drought", ux(0.06), ySea - H * 0.09, WARM_INK, "left", fs * 0.88);
        c.globalAlpha = 1;
      }
      if (dryWest > 0.02) {
        c.globalAlpha = Math.min(1, dryWest);
        text("sinking air, drought", ux(0.96), ySea - H * 0.09, WARM_INK, "right", fs * 0.88);
        c.globalAlpha = 1;
      }

      // Land.
      c.fillStyle = LAND;
      c.beginPath();
      c.moveTo(0, yBot + 2);
      c.lineTo(0, ySea - H * 0.03);
      c.lineTo(x0 + W * 0.012, ySea + 6);
      c.lineTo(x0 + W * 0.012, yBot + 2);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(W, yBot + 2);
      c.lineTo(W, ySea - H * 0.05);
      c.lineTo(x1 - W * 0.008, ySea - H * 0.068);
      c.lineTo(x1 - W * 0.03, ySea + 6);
      c.lineTo(x1 - W * 0.03, yBot + 2);
      c.closePath();
      c.fill();
      c.fillStyle = PAPER;
      c.fillRect(0, yBot, W, H - yBot);

      const footY = yBot + (H - yBot) / 2;
      text("Indonesia, north Australia", 8, footY, `rgba(${INK},0.62)`, "left", fs * 0.84);
      text("Peru, Ecuador", W - 8, footY, `rgba(${INK},0.62)`, "right", fs * 0.84);

      for (const [u, name] of [
        [0, "120°E"],
        [0.375, "180°"],
        [0.75, "120°W"],
        [1, "80°W"],
      ] as Array<[number, string]>) {
        const x = ux(u);
        c.strokeStyle = `rgba(${INK},0.26)`;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x, ySea - H * 0.02);
        c.lineTo(x, ySea - H * 0.004);
        c.stroke();
        text(
          name,
          x,
          ySea - H * 0.031,
          `rgba(${INK},0.5)`,
          u === 0 ? "left" : u === 1 ? "right" : "center",
          fs * 0.78,
        );
      }

      const bx0 = ux(NINO34_WEST);
      const bx1 = ux(NINO34_EAST);
      const by = yBot - 16;
      c.strokeStyle = `rgba(${PAPER_RGB},0.6)`;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(bx0, by - 5);
      c.lineTo(bx0, by);
      c.lineTo(bx1, by);
      c.lineTo(bx1, by - 5);
      c.stroke();
      text("Niño 3.4", (bx0 + bx1) / 2, by + fs * 0.95, `rgba(${PAPER_RGB},0.75)`, "center", fs * 0.82);

      raf = requestAnimationFrame(draw);
    }

    measure();
    raf = requestAnimationFrame(draw);

    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    });
    io.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="font-display block h-full w-full"
      aria-label="Cross-section of the equatorial Pacific from Indonesia to Peru, showing the trade winds, the warm pool, the thermocline, rainfall and upwelling responding to the state you choose."
    />
  );
}
