/**
 * extract-frames.mjs
 * Extracts every frame from public/scroll.mp4 into public/frames/ as JPEG images.
 * Uses ffmpeg-static for a self-contained binary — no system FFmpeg required.
 *
 * Run with:  node scripts/extract-frames.mjs
 */
import { createRequire } from 'module';
import { spawnSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require   = createRequire(import.meta.url);

// ── paths ────────────────────────────────────────────────────────────────────
const ROOT      = path.resolve(__dirname, '..');
const INPUT     = path.join(ROOT, 'public', 'scroll.mp4');
const OUT_DIR   = path.join(ROOT, 'public', 'frames');
const MANIFEST  = path.join(OUT_DIR, 'manifest.json');

// ── ffmpeg binary from ffmpeg-static ─────────────────────────────────────────
let ffmpegBin;
try {
  ffmpegBin = require('ffmpeg-static');
} catch (e) {
  console.error('❌  ffmpeg-static not found. Run: npm install --save-dev ffmpeg-static');
  process.exit(1);
}
console.log(`✅  FFmpeg binary: ${ffmpegBin}`);

// ── sanity checks ─────────────────────────────────────────────────────────────
if (!fs.existsSync(INPUT)) {
  console.error(`❌  Source video not found at: ${INPUT}`);
  process.exit(1);
}

// ── clean + recreate output directory ────────────────────────────────────────
if (fs.existsSync(OUT_DIR)) {
  console.log('🗑️   Cleaning old frames …');
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
}
fs.mkdirSync(OUT_DIR, { recursive: true });

// ── probe video for duration & fps ────────────────────────────────────────────
console.log('🔍  Probing video metadata …');
let duration = 0;
let nativeFps = 24;

const probe = spawnSync(ffmpegBin, ['-i', INPUT], {
  encoding : 'utf8',
  stdio    : ['ignore', 'pipe', 'pipe'],
});
const probeOutput = (probe.stdout || '') + (probe.stderr || '');

const durMatch = probeOutput.match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
if (durMatch) {
  duration = parseInt(durMatch[1]) * 3600 +
             parseInt(durMatch[2]) * 60  +
             parseFloat(durMatch[3]);
}
const fpsMatch = probeOutput.match(/(\d+(?:\.\d+)?)\s*fps/);
if (fpsMatch) nativeFps = parseFloat(fpsMatch[1]);

// Cap target fps at 24 — native rate, perfectly smooth for scroll scrubbing
const TARGET_FPS  = Math.min(Math.round(nativeFps), 24);
const FRAME_COUNT = Math.round(duration * TARGET_FPS);

console.log(`\n📽️   Video info:`);
console.log(`     Duration  : ${duration.toFixed(2)}s`);
console.log(`     Native    : ${nativeFps} fps`);
console.log(`     Target    : ${TARGET_FPS} fps → ~${FRAME_COUNT} frames expected`);
console.log(`     Output    : ${OUT_DIR}\n`);

// ── extract frames as JPEG (jpeg2 muxer is most reliable cross-platform) ──────
console.log('⚙️   Extracting frames as JPEG …\n');

const outputPattern = path.join(OUT_DIR, 'frame%05d.jpg');

const result = spawnSync(
  ffmpegBin,
  [
    '-i',       INPUT,
    '-vf',      `fps=${TARGET_FPS},scale=1280:-2`,  // 1280px wide — good balance of quality vs RAM
    '-q:v',     '3',             // JPEG quality: 1 (best) … 31 (worst) — 3 is excellent
    '-f',       'image2',
    outputPattern,
  ],
  {
    encoding   : 'utf8',
    maxBuffer  : 100 * 1024 * 1024,
    stdio      : ['ignore', 'pipe', 'pipe'],
    timeout    : 300_000,          // 5 min timeout
  }
);

if (result.error) {
  console.error('❌  Spawn error:', result.error);
  process.exit(1);
}

// Show last progress line from stderr
const stderrLines = (result.stderr || '').split('\n');
const lastProgress = stderrLines.filter(l => l.includes('frame=')).pop();
if (lastProgress) {
  console.log('   FFmpeg final status:', lastProgress.trim());
}

// ── count actual output files ─────────────────────────────────────────────────
const produced = fs.readdirSync(OUT_DIR)
  .filter(f => f.endsWith('.jpg'))
  .sort();

if (produced.length === 0) {
  console.error('❌  No frames were produced. FFmpeg stderr:');
  console.error(result.stderr?.slice(-3000));
  process.exit(1);
}

console.log(`\n✅  Extracted ${produced.length} frames into public/frames/`);

// ── write manifest.json ─────────────────────────────────────────────────────
const manifest = {
  totalFrames : produced.length,
  fps         : TARGET_FPS,
  duration    : duration,
  format      : 'jpg',
};
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
console.log(`📄  Manifest → ${MANIFEST}`);
console.log(`\n🚀  Done! Frames: /frames/frame00001.jpg … /frames/frame${String(produced.length).padStart(5,'0')}.jpg`);

// ── calculate total size ────────────────────────────────────────────────────
let totalBytes = 0;
for (const f of produced) {
  totalBytes += fs.statSync(path.join(OUT_DIR, f)).size;
}
console.log(`📦  Total size: ${(totalBytes / 1024 / 1024).toFixed(1)} MB for ${produced.length} frames`);
