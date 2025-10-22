# Drishti – Image-to-Video AI Agent

Drishti is a Next.js web application that converts a single reference image and a Hindi/English motion prompt into a stylised MP4 clip. The app simulates an autonomous creative agent that ingests assets, plans a motion treatment, synthesizes frames using FFmpeg filters, and delivers a downloadable cinematic video in seconds.

## ✨ Features

- Drag & drop image upload with prompt-driven motion controls
- Agent timeline that visualises ingestion, planning, synthesis, and render phases
- Motion heuristics that map prompt keywords to zoom, pan, drift, or orbit camera moves
- Automatic look grading (neon, warm sunset, moody cinematic, cool night, retro, rain) inferred from the prompt
- Server-side MP4 rendering via `fluent-ffmpeg` + `ffmpeg-static`, ensuring Vercel-compatible binaries

## 🚀 Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000` to start generating motion clips.

## 🧠 Prompt Tips

- `"Slow zoom-in on the artist, neon cyberpunk lighting"` → punchy zoom with neon glow
- `"Vintage sway to the left with soft rain"` → drifting pan with grain and rain noise
- `"Orbit around the sculpture in a moody cinematic tone"` → orbit camera with cinematic grade

## 🛠 Tech Stack

- Next.js 14 App Router
- React 18 (client components for interactivity)
- `fluent-ffmpeg` + `ffmpeg-static` for deterministic video synthesis on Node runtimes
- TypeScript for end-to-end type safety

## 📦 Project Structure

```
app/
 ├─ api/generate/route.ts   # Video synthesis endpoint (FFmpeg pipeline)
 ├─ layout.tsx              # Global layout & metadata
 ├─ page.tsx                # Agent UI and orchestration
 └─ globals.css             # Minimal styling tokens
```

## ✅ Production Readiness

- Works on Vercel’s Node runtime thanks to `ffmpeg-static`
- Cleans up temporary assets after each render
- Enforces prompt + image validation with helpful Hindi error messaging

Enjoy crafting cinematic stories from a single frame with Agent Drishti!
