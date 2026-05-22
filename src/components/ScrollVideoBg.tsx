import { useEffect, useRef, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';

// ─── Types ────────────────────────────────────────────────────────────────────
interface FrameManifest {
  totalFrames: number;
  fps: number;
  duration: number;
  format: string;
}

// ─── Lerp helper ─────────────────────────────────────────────────────────────
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ─── Pre-loader: fetches all frames into HTMLImageElement[] ──────────────────
async function preloadFrames(
  totalFrames: number,
  onProgress: (loaded: number, total: number) => void
): Promise<HTMLImageElement[]> {
  const images: HTMLImageElement[] = new Array(totalFrames);
  let loaded = 0;

  const loadImage = (index: number): Promise<void> =>
    new Promise(resolve => {
      const img = new Image();
      // Pad frame number to 5 digits: 00001, 00002, …
      const n   = String(index + 1).padStart(5, '0');
      img.src   = `/frames/frame${n}.jpg`;
      img.onload = () => {
        images[index] = img;
        loaded++;
        onProgress(loaded, totalFrames);
        resolve();
      };
      img.onerror = () => {
        // On error still resolve so we don't stall; slot stays undefined
        loaded++;
        onProgress(loaded, totalFrames);
        resolve();
      };
    });

  // Batch-load in groups of 10 to avoid exhausting TCP connections
  const BATCH = 10;
  for (let i = 0; i < totalFrames; i += BATCH) {
    const batch = [];
    for (let j = i; j < Math.min(i + BATCH, totalFrames); j++) {
      batch.push(loadImage(j));
    }
    await Promise.all(batch);
  }

  return images;
}

// ─── Component ───────────────────────────────────────────────────────────────
export function ScrollVideoBg() {
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const location     = useLocation();

  // Refs that survive re-renders without triggering them
  const framesRef      = useRef<HTMLImageElement[]>([]);
  const totalFramesRef = useRef(0);
  const scrollRatioRef = useRef(0);    // raw target  (0–1)
  const lerpedRatioRef = useRef(0);    // smoothed value chasing scrollRatioRef
  const rafIdRef       = useRef(0);
  const isReadyRef     = useRef(false);

  // Hero image opacity for the crossfade effect at the top of the page
  const [heroOpacity, setHeroOpacity]   = useState(1);

  // Loading progress shown while frames pre-load
  const [loadProgress, setLoadProgress] = useState(0);   // 0–100
  const [isLoaded, setIsLoaded]         = useState(false);

  const isAdmin = location.pathname.startsWith('/admin');

  // ── scroll listener — only updates a ref, never touches DOM ────────────────
  const handleScroll = useCallback(() => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    scrollRatioRef.current = maxScroll > 0 ? window.scrollY / maxScroll : 0;

    // Hero image crossfade: fade from 1 → 0 over the first 500px
    const fadeRange = 500;
    setHeroOpacity(prev => {
      const next = Math.max(0, 1 - window.scrollY / fadeRange);
      return Math.abs(next - prev) > 0.005 ? next : prev; // avoid trivial re-renders
    });
  }, []);

  // ── rAF render loop — completely decoupled from scroll event ───────────────
  const startRenderLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tick = () => {
      if (!isReadyRef.current) {
        rafIdRef.current = requestAnimationFrame(tick);
        return;
      }

      // LERP: chase the scroll target with a smooth lag factor
      // Factor 0.08 → silky cinematic deceleration; increase for snappier feel
      const LERP_FACTOR = 0.08;
      const diff = scrollRatioRef.current - lerpedRatioRef.current;
      if (Math.abs(diff) > 0.00005) {
        lerpedRatioRef.current = lerp(lerpedRatioRef.current, scrollRatioRef.current, LERP_FACTOR);
      } else {
        lerpedRatioRef.current = scrollRatioRef.current;
      }

      // Map lerped ratio to an exact frame index
      const total  = totalFramesRef.current;
      const rawIdx = lerpedRatioRef.current * (total - 1);
      const idx    = Math.max(0, Math.min(total - 1, Math.round(rawIdx)));

      const img = framesRef.current[idx];
      if (img) {
        // Resize canvas to window if needed (only on resize, cheap branch)
        if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
          canvas.width  = window.innerWidth;
          canvas.height = window.innerHeight;
        }

        // Cover-fit the frame: maintain aspect ratio, center-crop
        const cW = canvas.width;
        const cH = canvas.height;
        const iW = img.naturalWidth;
        const iH = img.naturalHeight;
        const scale  = Math.max(cW / iW, cH / iH);
        const drawW  = iW * scale;
        const drawH  = iH * scale;
        const drawX  = (cW - drawW) / 2;
        const drawY  = (cH - drawH) / 2;

        ctx.drawImage(img, drawX, drawY, drawW, drawH);
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, []);

  // ── mount: load manifest → preload frames → start loop ────────────────────
  useEffect(() => {
    if (isAdmin) return;

    let cancelled = false;

    const init = async () => {
      // 1. Fetch manifest to know total frame count
      let manifest: FrameManifest;
      try {
        const res = await fetch('/frames/manifest.json');
        manifest  = await res.json();
      } catch (e) {
        console.error('[ScrollVideoBg] Could not load /frames/manifest.json', e);
        return;
      }

      if (cancelled) return;

      totalFramesRef.current = manifest.totalFrames;

      // 2. Preload all frames with progress reporting
      const images = await preloadFrames(manifest.totalFrames, (loaded, total) => {
        if (!cancelled) setLoadProgress(Math.round((loaded / total) * 100));
      });

      if (cancelled) return;

      framesRef.current  = images;
      isReadyRef.current = true;
      setIsLoaded(true);

      // 3. Set initial canvas size
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width  = window.innerWidth;
        canvas.height = window.innerHeight;
      }

      // Draw frame 0 immediately so there's no blank canvas on load
      const ctx = canvas?.getContext('2d');
      if (ctx && images[0]) {
        const cW = canvas!.width, cH = canvas!.height;
        const iW = images[0].naturalWidth, iH = images[0].naturalHeight;
        const scale = Math.max(cW / iW, cH / iH);
        ctx.drawImage(images[0], (cW - iW * scale) / 2, (cH - iH * scale) / 2, iW * scale, iH * scale);
      }
    };

    // Attach scroll listener
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Handle window resize: just update canvas dimensions; rAF loop redraws
    const onResize = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width  = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', onResize);

    // Start the rAF loop immediately (will wait for isReadyRef before drawing)
    startRenderLoop();

    // Kick off async init
    init();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafIdRef.current);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', onResize);
      isReadyRef.current = false;
    };
  }, [isAdmin, handleScroll, startRenderLoop]);

  if (isAdmin) return null;

  return (
    <div className="fixed inset-0 -z-10 w-full h-full overflow-hidden bg-black pointer-events-none">

      {/* ── Canvas: the high-performance rendering layer ── */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ opacity: isLoaded ? 0.55 : 0 }}
      />

      {/* ── Hero image crossfade: visible at top of page, fades as user scrolls ── */}
      <img
        src="https://images.unsplash.com/photo-1614200187524-dc4b892acf16?auto=format&fit=crop&q=80&w=2000"
        alt=""
        aria-hidden="true"
        style={{
          opacity        : heroOpacity * 0.35,
          transition     : 'opacity 0.1s linear',
          willChange     : 'opacity',
        }}
        className="absolute inset-0 w-full h-full object-cover scale-105"
      />

      {/* ── Loading overlay: shown while frames pre-load ── */}
      {!isLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
          <div className="w-64 h-0.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--color-neon-blue)] transition-all duration-300"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
          <span className="font-mono text-[10px] text-white/30 tracking-[0.3em] uppercase">
            Loading · {loadProgress}%
          </span>
        </div>
      )}

      {/* ── Premium ambient gradient overlay for readability ── */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/65 to-[var(--bg-primary)]/85 opacity-65" />
    </div>
  );
}
