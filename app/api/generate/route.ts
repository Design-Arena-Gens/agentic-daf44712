import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import { NextRequest } from 'next/server';

if (!ffmpegStatic) {
  throw new Error('FFmpeg binary not found. Please ensure ffmpeg-static is installed.');
}

ffmpeg.setFfmpegPath(ffmpegStatic as string);

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VIDEO_DURATION_SECONDS = 6;

const cleanup = async (filePath: string) => {
  try {
    await fs.unlink(filePath);
  } catch {
    // ignore cleanup errors
  }
};

const EFFECT_KEYWORDS: Record<string, MotionEffect> = {
  'zoom in': 'zoom-in',
  'zoom-in': 'zoom-in',
  push: 'zoom-in',
  closer: 'zoom-in',
  magnify: 'zoom-in',
  'zoom out': 'zoom-out',
  'zoom-out': 'zoom-out',
  pull: 'zoom-out',
  wider: 'zoom-out',
  retreat: 'zoom-out',
  left: 'pan-left',
  right: 'pan-right',
  drift: 'drift',
  sway: 'drift',
  orbit: 'drift',
  rotate: 'orbit',
  circle: 'orbit',
  orbiting: 'orbit',
};

type MotionEffect =
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'drift'
  | 'orbit';

function selectEffect(prompt: string): MotionEffect {
  const lowered = prompt.toLowerCase();
  for (const keyword of Object.keys(EFFECT_KEYWORDS)) {
    if (lowered.includes(keyword)) {
      return EFFECT_KEYWORDS[keyword];
    }
  }
  return 'zoom-in';
}

function buildFilterForEffect(effect: MotionEffect) {
  switch (effect) {
    case 'zoom-out':
      return "zoompan=z='max(zoom-0.0018,1)':d=180:s=1280x720";
    case 'pan-left':
      return "zoompan=z='1.12':x='iw*(1-1/zoom)/2 - on*2.2':y='ih*(1-1/zoom)/2':d=180:s=1280x720";
    case 'pan-right':
      return "zoompan=z='1.12':x='iw*(1-1/zoom)/2 + on*2.2':y='ih*(1-1/zoom)/2':d=180:s=1280x720";
    case 'orbit':
      return "zoompan=z='1.18+0.02*sin(on/15)':x='(iw-ow)/2 + 40*sin(on/10)':y='(ih-oh)/2 + 40*cos(on/12)':d=180:s=1280x720";
    case 'drift':
      return "zoompan=z='1.08+0.015*sin(on/18)':x='(iw-ow)/2 + 20*sin(on/24)':y='(ih-oh)/2 + 20*cos(on/30)':d=180:s=1280x720";
    case 'zoom-in':
    default:
      return "zoompan=z='min(zoom+0.0018,1.4)':d=180:s=1280x720";
  }
}

function buildLookFilter(prompt: string) {
  const lowered = prompt.toLowerCase();
  if (lowered.includes('neon') || lowered.includes('cyber')) {
    return 'eq=saturation=1.35:contrast=1.08';
  }
  if (lowered.includes('warm') || lowered.includes('sunset')) {
    return 'colorbalance=rs=.25:gs=.15:bs=-.05';
  }
  if (lowered.includes('moody') || lowered.includes('cinematic')) {
    return 'curves=preset=medium_contrast';
  }
  if (lowered.includes('cool') || lowered.includes('night')) {
    return 'eq=brightness=-0.02:saturation=0.85:contrast=1.05';
  }
  return 'eq=saturation=1.1:contrast=1.02';
}

function parseNoise(prompt: string) {
  const lowered = prompt.toLowerCase();
  if (lowered.includes('rain') || lowered.includes('storm')) {
    return 'format=yuv420p,noise=alls=18:allf=t';
  }
  if (lowered.includes('vintage') || lowered.includes('retro')) {
    return 'format=yuv420p,curves=preset=vintage';
  }
  return 'format=yuv420p';
}

export async function POST(req: NextRequest) {
  let inputPath: string | null = null;
  let outputPath: string | null = null;
  try {
    const formData = await req.formData();
    const prompt = (formData.get('prompt') as string | null)?.trim();
    const image = formData.get('image') as File | null;

    if (!prompt) {
      return new Response('Prompt required', { status: 400 });
    }

    if (!image) {
      return new Response('Image file required', { status: 400 });
    }

    if (image.size > 15 * 1024 * 1024) {
      return new Response('Image size should be under 15MB.', { status: 400 });
    }

    const inputId = randomUUID();
    const outputId = randomUUID();
    inputPath = path.join(tmpdir(), `${inputId}.png`);
    outputPath = path.join(tmpdir(), `${outputId}.mp4`);

    const arrayBuffer = await image.arrayBuffer();
    await fs.writeFile(inputPath, Buffer.from(arrayBuffer));

    const motionEffect = buildFilterForEffect(selectEffect(prompt));
    const lookFilter = buildLookFilter(prompt);
    const noiseFilter = parseNoise(prompt);

    const safeInputPath = inputPath;
    const safeOutputPath = outputPath;

    if (!safeInputPath || !safeOutputPath) {
      throw new Error('Video pipeline failed to initialize paths.');
    }

    await new Promise<void>((resolve, reject) => {
      ffmpeg()
        .input(safeInputPath)
        .inputOptions(['-loop 1'])
        .videoFilters(
          [motionEffect, 'fps=30', lookFilter, noiseFilter].filter(Boolean)
        )
        .duration(VIDEO_DURATION_SECONDS)
        .outputOptions([
          '-movflags',
          'faststart',
          '-pix_fmt',
          'yuv420p',
        ])
        .size('1280x720')
        .output(safeOutputPath)
        .on('end', () => resolve())
        .on('error', (error) => reject(error))
        .run();
    });

    const file = await fs.readFile(safeOutputPath);

    return new Response(file, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': file.length.toString(),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Video generation failed', error);
    return new Response('Video generation failed.', { status: 500 });
  } finally {
    if (inputPath) {
      await cleanup(inputPath);
    }
    if (outputPath) {
      await cleanup(outputPath);
    }
  }
}
