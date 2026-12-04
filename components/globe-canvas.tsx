"use client";

import { geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { useEffect, useRef } from "react";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import { convectionCentre, windStrength } from "@/lib/enso";
import { type Grid, sampleGrid } from "@/lib/live";
import {
  anomalyColor,
  boxPolygon,
  convectionLon,
  facing,
  globeAnomaly,
  globeSst,
  temperatureColor,
  unproject,
} from "@/lib/globe";
import { COOL_RGB, INK, LAND, PAPER_RGB, WARM_INK } from "@/lib/palette";

export type GlobeMode = "temperature" | "anomaly";

/** The field is smooth, so a small raster upscales without anyone noticing. */
const FIELD = 170;
const NINO34 = boxPolygon(-170, -120, -5, 5);
const GRATICULE = geoGraticule10();
const WIND_LATS = [-11, 0, 11];

type Props = {
  state: number;
  mode: GlobeMode;
  grid: Grid | null;
  /** Measured trade wind in the model's units; null draws the model's own. */
  wind: number | null;
  /** True while it sits under the title: drift round. False: settle on the Pacific. */
  spin: boolean;
};

export default function GlobeCanvas({ state, mode, grid, wind, spin }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ state, mode, grid, wind, spin });

  useEffect(() => {
    live.current = { state, mode, grid, wind, spin };
  }, [state, mode, grid, wind, spin]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // rotate() is d3's convention: the point at [-rot0, -rot1] sits at the centre.
    const rot: [number, number] = [-200, -10];
    const HOME = rot[0];
    // Once someone turns it by hand, it stays where they left it.
    let handled = false;
    let land: GeoJSON.Feature<GeoJSON.MultiPolygon> | null = null;
    let visible = true;
    let cur = live.current.state;
    let windPhase = 0;
    let last = 0;
    let raf = 0;

    const field = document.createElement("canvas");
    field.width = FIELD;
    field.height = FIELD;
    const fieldCtx = field.getContext("2d")!;
    const image = fieldCtx.createImageData(FIELD, FIELD);

    const projection = geoOrthographic().rotate(rot).translate([0, 0]).scale(1);
    const path = geoPath(projection, ctx);

    fetch("/land-110m.json")
      .then((r) => r.json())
      .then((topo: Topology) => {
        land = feature(topo, topo.objects.land) as unknown as GeoJSON.Feature<GeoJSON.MultiPolygon>;
      })
      .catch(() => {
        /* The ocean and the pattern still read without coastlines. */
      });

    let W = 0;
    let H = 0;
    let R = 0;
    let cx = 0;
    let cy = 0;

    function measure() {
      const r = canvas!.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      canvas!.width = Math.round(W * dpr);
      canvas!.height = Math.round(H * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) / 2 - Math.min(W, H) * 0.045;
      cx = W / 2;
      cy = H / 2;
      projection.translate([cx, cy]).scale(R);
    }

    function paintField(e: number, mode: GlobeMode, grid: Grid | null) {
      const lon0 = -rot[0];
      const lat0 = -rot[1];
      const data = image.data;
      const half = FIELD / 2;
      let i = 0;
      for (let py = 0; py < FIELD; py++) {
        const ny = (py + 0.5 - half) / half;
        for (let px = 0; px < FIELD; px++, i += 4) {
          const nx = (px + 0.5 - half) / half;
          const ll = unproject(nx, ny, lon0, lat0);
          if (!ll) {
            data[i + 3] = 0;
            continue;
          }
          let value: number | null;
          if (grid) {
            value = sampleGrid(grid, mode === "temperature" ? "sst" : "anom", ll[0], ll[1]);
            // Land and ice have no observation; the coastline fill covers them.
            if (value === null) value = mode === "temperature" ? -2 : 0;
          } else {
            value =
              mode === "temperature" ? globeSst(ll[0], ll[1], e) : globeAnomaly(ll[0], ll[1], e);
          }
          const [r, g, b] = mode === "temperature" ? temperatureColor(value) : anomalyColor(value);
          data[i] = r;
          data[i + 1] = g;
          data[i + 2] = b;
          data[i + 3] = 255;
        }
      }
      fieldCtx.putImageData(image, 0, 0);
    }

    function draw(time: number) {
      const c = ctx!;
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016;
      last = time;

      if (!visible) {
        raf = requestAnimationFrame(draw);
        return;
      }

      const { state: target, mode, grid, wind, spin } = live.current;
      if (!handled && !reduce) {
        if (spin) {
          rot[0] += dt * 8;
        } else {
          // Shortest way home, so it never unwinds a whole turn.
          const off = ((((HOME - rot[0]) % 360) + 540) % 360) - 180;
          rot[0] += off * Math.min(1, dt * 2.4);
        }
        projection.rotate(rot);
      }
      cur += (target - cur) * (reduce ? 1 : Math.min(1, dt * 3.2));
      const e = cur;
      const lon0 = -rot[0];
      const lat0 = -rot[1];

      c.clearRect(0, 0, W, H);

      // Halo, so the globe sits in water rather than on a flat page.
      const halo = c.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.14);
      halo.addColorStop(0, `rgba(${COOL_RGB},0.3)`);
      halo.addColorStop(1, `rgba(${COOL_RGB},0)`);
      c.fillStyle = halo;
      c.beginPath();
      c.arc(cx, cy, R * 1.14, 0, Math.PI * 2);
      c.fill();

      paintField(e, mode, grid);
      c.save();
      c.beginPath();
      c.arc(cx, cy, R, 0, Math.PI * 2);
      c.clip();
      c.imageSmoothingEnabled = true;
      c.drawImage(field, cx - R, cy - R, R * 2, R * 2);
      c.restore();

      c.strokeStyle = `rgba(${INK},0.1)`;
      c.lineWidth = 0.6;
      c.beginPath();
      path(GRATICULE);
      c.stroke();

      if (land) {
        c.fillStyle = LAND;
        c.beginPath();
        path(land);
        c.fill();
        c.strokeStyle = `rgba(${INK},0.22)`;
        c.lineWidth = 0.7;
        c.stroke();
      }

      // Trade winds, drifting west along the tropics.
      const ws = wind ?? windStrength(e);
      if (!reduce) windPhase -= ws * dt * 9;
      const arrowColor = ws >= 0 ? `rgba(${INK},0.92)` : WARM_INK;
      for (const lat of WIND_LATS) {
        for (let k = 0; k < 14; k++) {
          const lon = 120 + ((k * 12 + windPhase) % 168);
          const wrapped = lon > 180 ? lon - 360 : lon;
          const face = facing(wrapped, lat, lon0, lat0);
          if (face < 0.12) continue;
          const here = projection([wrapped, lat]);
          const ahead = projection([wrapped + (ws >= 0 ? -3 : 3), lat]);
          if (!here || !ahead) continue;
          const dx = ahead[0] - here[0];
          const dy = ahead[1] - here[1];
          const len = Math.hypot(dx, dy) || 1;
          const size = R * 0.055 * Math.min(1.1, Math.abs(ws) + 0.18);
          const ex = here[0] + (dx / len) * size;
          const ey = here[1] + (dy / len) * size;
          c.globalAlpha = Math.min(1, face * 1.6) * Math.min(1, Math.abs(ws) * 1.2 + 0.15);
          c.strokeStyle = arrowColor;
          c.fillStyle = arrowColor;
          c.lineWidth = 1.4;
          c.lineCap = "round";
          c.beginPath();
          c.moveTo(here[0], here[1]);
          c.lineTo(ex, ey);
          c.stroke();
          const a = Math.atan2(ey - here[1], ex - here[0]);
          c.beginPath();
          c.moveTo(ex, ey);
          c.lineTo(ex - 5 * Math.cos(a - 0.42), ey - 5 * Math.sin(a - 0.42));
          c.lineTo(ex - 5 * Math.cos(a + 0.42), ey - 5 * Math.sin(a + 0.42));
          c.closePath();
          c.fill();
        }
      }
      c.globalAlpha = 1;

      // Where the air is rising, and the rain with it.
      const clon = convectionLon(convectionCentre(e));
      const cface = facing(clon, 0, lon0, lat0);
      if (cface > 0.05) {
        c.globalAlpha = Math.min(1, cface * 1.8);
        const spread = R * 0.15 * Math.max(0.4, cface);
        for (const [dLon, dLat, size] of [
          [0, 1, 1],
          [-7, 4, 0.62],
          [7, -3, 0.66],
          [-4, -6, 0.5],
          [5, 7, 0.52],
        ]) {
          const p = projection([clon + dLon, dLat]);
          if (!p) continue;
          const rad = spread * size;
          const blob = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], rad);
          blob.addColorStop(0, `rgba(${PAPER_RGB},0.95)`);
          blob.addColorStop(0.5, `rgba(${PAPER_RGB},0.7)`);
          blob.addColorStop(1, `rgba(${PAPER_RGB},0)`);
          c.fillStyle = blob;
          c.beginPath();
          c.arc(p[0], p[1], rad, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 1;
      }

      // The box the index is measured in.
      c.strokeStyle = `rgba(${INK},0.62)`;
      c.lineWidth = 1.2;
      c.setLineDash([4, 3]);
      c.beginPath();
      path(NINO34);
      c.stroke();
      c.setLineDash([]);

      const boxCentre = projection([-145, 5]);
      if (boxCentre && facing(-145, 5, lon0, lat0) > 0.25) {
        c.font = `500 ${Math.max(10, R * 0.045)}px ${getComputedStyle(canvas!).fontFamily}`;
        c.fillStyle = `rgba(${INK},0.8)`;
        c.textAlign = "center";
        c.textBaseline = "bottom";
        c.fillText("Niño 3.4", boxCentre[0], boxCentre[1] - R * 0.02);
      }

      c.strokeStyle = `rgba(${INK},0.3)`;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(cx, cy, R, 0, Math.PI * 2);
      c.stroke();

      raf = requestAnimationFrame(draw);
    }

    // Dragging spins the globe.
    let dragging = false;
    let px = 0;
    let py = 0;

    function onDown(ev: PointerEvent) {
      handled = true;
      dragging = true;
      px = ev.clientX;
      py = ev.clientY;
      canvas!.setPointerCapture(ev.pointerId);
    }
    function onMove(ev: PointerEvent) {
      if (!dragging) return;
      const k = 75 / R;
      rot[0] += (ev.clientX - px) * k;
      rot[1] = Math.max(-70, Math.min(70, rot[1] - (ev.clientY - py) * k));
      px = ev.clientX;
      py = ev.clientY;
      projection.rotate(rot);
    }
    function onUp(ev: PointerEvent) {
      dragging = false;
      if (canvas!.hasPointerCapture(ev.pointerId)) canvas!.releasePointerCapture(ev.pointerId);
    }
    function onKey(ev: KeyboardEvent) {
      handled = true;
      const step = ev.shiftKey ? 15 : 5;
      if (ev.key === "ArrowLeft") rot[0] -= step;
      else if (ev.key === "ArrowRight") rot[0] += step;
      else if (ev.key === "ArrowUp") rot[1] = Math.min(70, rot[1] + step);
      else if (ev.key === "ArrowDown") rot[1] = Math.max(-70, rot[1] - step);
      else return;
      ev.preventDefault();
      projection.rotate(rot);
    }

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("keydown", onKey);

    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    });
    io.observe(canvas);
    const ro = new ResizeObserver(measure);
    ro.observe(canvas);

    measure();
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      tabIndex={0}
      role="img"
      className="font-display block h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      aria-label="An interactive globe of the Pacific. Drag it sideways, or use the arrow keys, to turn it. It shows either today's observed sea surface temperature or a model you drive between La Niña and El Niño."
    />
  );
}
