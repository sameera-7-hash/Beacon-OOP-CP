import { useEffect, useRef } from "react";

// The custom cursor from My-Website (initCursorTrail): a smooth line
// that follows the pointer, with fading dots shrinking along it. Ported
// to React and tinted from the theme (--cursor-trail / --cursor-dot).
// Mouse and pen only, skipped for reduced motion, and the animation loop
// stops while the pointer is still, so an idle page costs nothing.
const MAX_POINTS = 28;
const LIFETIME_MS = 900;

function CursorTrail() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reduceMotion.matches) return undefined;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let points = [];
    let frame = 0;
    let colors = null;

    const readColors = () => {
      const style = getComputedStyle(document.documentElement);
      colors = {
        trail: style.getPropertyValue("--cursor-trail").trim() || "rgba(98, 129, 65, 0.34)",
        dot: style.getPropertyValue("--cursor-dot").trim() || "#8bae66",
      };
    };

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * ratio;
      canvas.height = window.innerHeight * ratio;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = () => {
      const now = performance.now();
      points = points.filter((p) => now - p.time < LIFETIME_MS);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (points.length > 2) {
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length - 1; i++) {
          const current = points[i];
          const next = points[i + 1];
          ctx.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2);
        }
        ctx.strokeStyle = colors.trail;
        ctx.lineWidth = 2.8;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
      }

      ctx.fillStyle = colors.dot;
      points.forEach((point, j) => {
        const alpha = Math.max(0, 1 - (now - point.time) / LIFETIME_MS);
        const size = 10 * ((points.length - j) / points.length) + 3;
        ctx.globalAlpha = alpha * 0.22;
        ctx.beginPath();
        ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      frame = points.length ? requestAnimationFrame(draw) : 0;
    };

    const onMove = (event) => {
      if (event.pointerType === "touch") return;
      points.push({ x: event.clientX, y: event.clientY, time: performance.now() });
      if (points.length > MAX_POINTS) points.splice(0, points.length - MAX_POINTS);
      if (!frame) {
        readColors(); // picks up a theme switch between bursts
        frame = requestAnimationFrame(draw);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} className="cursor-trail" aria-hidden="true" />;
}

export default CursorTrail;
