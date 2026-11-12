import { useEffect, useRef } from "react";

const GLYPHS = ["·", ".", ":", "-", "+", "~", "*"];
const CELL_W = 18;
const CELL_H = 22;
const FONT = '13px "JetBrains Mono Variable", monospace';
const FRAME_INTERVAL_MS = 50; // ~20 fps for calm, low-CPU motion

export default function AsciiBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let dpr = 1;
    let rafId = 0;
    let lastDraw = 0;
    let time = 0;

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      cols = Math.ceil(width / CELL_W) + 1;
      rows = Math.ceil(height / CELL_H) + 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = FONT;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
    }

    function drawFrame(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxDist = Math.hypot(cx, cy) || 1;

      for (let r = 0; r < rows; r++) {
        const y = r * CELL_H + CELL_H * 0.5;
        const ny = r * 0.14;

        for (let c = 0; c < cols; c++) {
          const x = c * CELL_W + CELL_W * 0.5;
          const nx = c * 0.11;

          // Layered slow harmonic waves for subtle topographic drift
          const w1 = Math.sin(nx * 1.4 + t * 0.42) * Math.cos(ny * 1.3 - t * 0.31);
          const w2 = Math.sin((nx - ny) * 1.15 + t * 0.24);
          const w3 = Math.cos(nx * 0.6 + ny * 0.8 - t * 0.18);
          const value = (w1 * 0.5 + w2 * 0.3 + w3 * 0.2 + 1) * 0.5;

          // Keep most cells empty so the canvas stays minimal and quiet
          if (value < 0.56) continue;

          const norm = (value - 0.56) / 0.44;
          const glyphIndex = Math.min(
            GLYPHS.length - 1,
            Math.floor(norm * GLYPHS.length),
          );

          // Gently soften alpha behind the central reading area
          const distRatio = Math.hypot(x - cx, y - cy) / maxDist;
          const centerMask = 0.42 + 0.58 * Math.min(1, distRatio * 1.25);
          const alpha = (0.03 + norm * 0.09) * centerMask;

          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.fillText(GLYPHS[glyphIndex], x, y);
        }
      }
    }

    function loop(now: number) {
      if (motionQuery.matches) return;

      if (!document.hidden && now - lastDraw >= FRAME_INTERVAL_MS) {
        const dt = lastDraw === 0 ? 0.016 : Math.min((now - lastDraw) / 1000, 0.1);
        lastDraw = now;
        time += dt;
        drawFrame(time);
      }

      rafId = window.requestAnimationFrame(loop);
    }

    function handleMotionChange() {
      window.cancelAnimationFrame(rafId);
      drawFrame(time);
      if (!motionQuery.matches) {
        lastDraw = 0;
        rafId = window.requestAnimationFrame(loop);
      }
    }

    resize();
    drawFrame(time);

    if (!motionQuery.matches) {
      rafId = window.requestAnimationFrame(loop);
    }

    window.addEventListener("resize", resize);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="ascii-bg" aria-hidden="true" />;
}
