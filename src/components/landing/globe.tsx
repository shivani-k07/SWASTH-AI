"use client";

import { useEffect, useRef } from "react";
import createGlobe, { type Globe } from "cobe";

type RGB = [number, number, number];

/* Navy land + butter-yellow rim/markers. Values verified against the cobe 2.0.1
   fragment shader so no channel clips (baseColor multiplies mapBrightness). */
const NAVY: RGB = [0.06, 0.11, 0.27]; // continents -> royal navy
const BUTTER: RGB = [1.0, 0.82, 0.3]; // markers
const BUTTER_GLOW: RGB = [1.0, 0.85, 0.45]; // rim + halo
const BUTTER_ARC: RGB = [1.0, 0.86, 0.45];

const MARKERS = [
  { location: [28.61, 77.21] as [number, number], size: 0.06 }, // New Delhi
  { location: [26.24, 73.02] as [number, number], size: 0.085 }, // Jodhpur
  { location: [25.75, 71.38] as [number, number], size: 0.05 }, // Barmer
  { location: [19.08, 72.88] as [number, number], size: 0.05 }, // Mumbai
  { location: [26.85, 80.95] as [number, number], size: 0.045 }, // Lucknow
  { location: [22.57, 88.36] as [number, number], size: 0.045 }, // Kolkata
  { location: [12.97, 77.59] as [number, number], size: 0.045 }, // Bengaluru
];

const ARCS = [
  { from: [25.75, 71.38] as [number, number], to: [26.24, 73.02] as [number, number] },
  { from: [26.24, 73.02] as [number, number], to: [28.61, 77.21] as [number, number] },
  { from: [19.08, 72.88] as [number, number], to: [28.61, 77.21] as [number, number] },
  { from: [22.57, 88.36] as [number, number], to: [26.85, 80.95] as [number, number] },
];

const SPIN = 0.0032;
const EASE = 0.09;
const DECAY = 0.94;
const PHI_INDIA = -1.34; // pre-centre the subcontinent

export function Globe({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    /* cobe re-parents the canvas into its own wrapper div, so React must NOT
       own the <canvas> — otherwise unmount throws NotFoundError on route change. */
    const canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      "Rotating globe highlighting Indian cities served by SWASTH AI"
    );
    canvas.style.cssText =
      "width:100%;height:100%;display:block;touch-action:none;cursor:grab;";
    host.appendChild(canvas);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const motionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionMQ.matches;

    let size = Math.max(240, Math.min(host.clientWidth, 620));

    const globe: Globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: size,
      height: size,
      phi: PHI_INDIA,
      theta: 0.22,
      dark: 1,
      diffuse: 1.4,
      mapSamples: 16000,
      mapBrightness: 3.4,
      mapBaseBrightness: 0.05,
      baseColor: NAVY,
      markerColor: BUTTER,
      glowColor: BUTTER_GLOW,
      opacity: 1,
      scale: 1.05,
      offset: [0, 0],
      markers: MARKERS,
      markerElevation: 0.05,
      arcs: ARCS,
      arcColor: BUTTER_ARC,
      arcWidth: 0.45,
      arcHeight: 0.4,
      context: { antialias: true, alpha: true },
    });

    const pointer = { x: null as number | null, movement: 0 };
    let rEasing = 0;
    let velocity = 0;
    let phi = PHI_INDIA;
    let theta = 0.22;
    let thetaTarget = 0.22;
    let raf = 0;
    let running = true;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!running) return;
      const target = pointer.x !== null ? pointer.movement : 0;
      rEasing += (target - rEasing) * EASE;
      if (pointer.x === null) {
        if (!reduced) phi += SPIN;
        phi += velocity;
        velocity *= DECAY;
      }
      theta += (thetaTarget - theta) * EASE;
      globe.update({ phi: phi + rEasing, theta }); // update() IS the draw call
    };

    const applySize = () => {
      const next = Math.max(240, Math.min(host.clientWidth, 620));
      if (next === size) return;
      size = next;
      globe.update({ width: next, height: next });
    };
    const ro = new ResizeObserver(applySize);
    ro.observe(host);

    const onVisibility = () => {
      const shouldRun = !document.hidden;
      if (shouldRun === running) return;
      running = shouldRun;
      if (running && !raf) raf = requestAnimationFrame(frame);
      else if (!running) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    const onMotion = () => {
      reduced = motionMQ.matches;
    };
    motionMQ.addEventListener("change", onMotion);

    const onDown = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.movement = 0;
      velocity = 0;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const ny = (e.clientY - r.top) / r.height;
      thetaTarget = 0.22 + (0.5 - ny) * 0.45;
      if (pointer.x !== null) {
        const delta = e.clientX - pointer.x;
        pointer.x = e.clientX;
        pointer.movement = delta * 0.006;
        velocity = delta * 0.00035;
      }
    };
    const onUp = () => {
      if (pointer.x === null) return;
      pointer.x = null;
      phi += rEasing;
      rEasing = 0;
      pointer.movement = 0;
      canvas.style.cursor = "grab";
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motionMQ.removeEventListener("change", onMotion);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      globe.destroy();
      host.replaceChildren(); // drop cobe's wrapper; StrictMode-safe
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 rounded-full blur-[90px] opacity-70"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(255,214,92,0.22), rgba(39,64,127,0.22) 55%, transparent 72%)",
        }}
      />
      <div ref={hostRef} className="relative aspect-square w-full" />
    </div>
  );
}

export default Globe;
