import { useEffect, useRef } from "react";

const STEP = 4;
const COLORS = ["#553078", "#7946ac", "#a777d4", "#d2aff3"];

function noise(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}
const FRAME_MS = 1000 / 30;

/** Small violet pixel clusters emerge, rise, and disperse like drifting embers. */
export default function PixelHeader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const ctx = context;
    const surface = canvas;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastFrame = 0;
    let time = 0;
    let visible = true;
    let clusters: { x: number; phase: number; duration: number; drift: number;
      pixels: { x: number; y: number; lift: number; shade: number }[] }[] = [];

    function draw() {
      ctx.clearRect(0, 0, width, height);
      for (const cluster of clusters) {
        const life = (time / cluster.duration + cluster.phase) % 1;
        const fade = Math.pow(Math.sin(life * Math.PI), 0.8);
        const spread = 8 + life * 24;
        const centerX = cluster.x + cluster.drift * life;
        const centerY = height * (0.7 - life * 0.62);

        for (const pixel of cluster.pixels) {
          // Snap each moving spark to the pixel grid; no blur or stretched trails.
          const x = Math.round((centerX + pixel.x * spread) / STEP) * STEP;
          const y = Math.round((centerY + pixel.y * spread - pixel.lift * life * 22) / STEP) * STEP;
          if (x < 0 || x > width - STEP || y < 0 || y > height - STEP) continue;
          const bottomFade = Math.max(0, 1 - y / height);
          ctx.globalAlpha = fade * bottomFade * (0.4 + pixel.shade * 0.17);
          ctx.fillStyle = COLORS[pixel.shade];
          ctx.fillRect(x, y, STEP - 1, STEP - 1);
        }
      }
      ctx.globalAlpha = 1;
    }

    function resize() {
      const rect = surface.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      surface.width = Math.round(width * dpr);
      surface.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.ceil(width / 22);
      clusters = Array.from({ length: count }, (_, index) => ({
        x: (index + 0.5) * width / count,
        phase: noise(index + 1),
        duration: 6 + noise(index + 101) * 5,
        drift: (noise(index + 201) - 0.5) * 32,
        pixels: Array.from({ length: 64 }, (_, pixel) => {
          const seed = index * 64 + pixel;
          return {
            x: (noise(seed + 301) - 0.5) * 2,
            y: (noise(seed + 401) - 0.5) * 1.5,
            lift: noise(seed + 501),
            shade: Math.min(3, Math.floor(noise(seed + 601) * 4)),
          };
        }),
      }));
      draw();
    }

    function animate(now: number) {
      if (now - lastFrame >= FRAME_MS) {
        time += lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 0;
        lastFrame = now;
        draw();
      }
      frame = window.requestAnimationFrame(animate);
    }

    function syncAnimation() {
      window.cancelAnimationFrame(frame);
      lastFrame = 0;
      if (!motion.matches && !document.hidden && visible) {
        frame = window.requestAnimationFrame(animate);
      } else {
        draw();
      }
    }

    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncAnimation();
    });
    resizeObserver.observe(surface);
    intersectionObserver.observe(surface);
    motion.addEventListener("change", syncAnimation);
    document.addEventListener("visibilitychange", syncAnimation);
    resize();
    syncAnimation();
    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      motion.removeEventListener("change", syncAnimation);
      document.removeEventListener("visibilitychange", syncAnimation);
    };
  }, []);

  return <canvas className="pixel-header" ref={canvasRef} aria-hidden="true" />;
}
