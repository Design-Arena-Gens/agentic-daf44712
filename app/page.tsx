'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';

const STEP_ORDER = [
  { id: 'ingest', label: 'Ingesting assets' },
  { id: 'plan', label: 'Planning motion directives' },
  { id: 'synthesize', label: 'Synthesizing video frames' },
  { id: 'render', label: 'Rendering final clip' },
];

type StepState = 'pending' | 'working' | 'done';

type AgentStep = {
  id: string;
  label: string;
  state: StepState;
};

function useAgentSteps() {
  const template = useMemo<AgentStep[]>(
    () => STEP_ORDER.map((step, index) => ({
      ...step,
      state: index === 0 ? 'working' : 'pending',
    })),
    []
  );
  const [steps, setSteps] = useState<AgentStep[]>(template);

  const reset = () =>
    setSteps(
      template.map((step, index) => ({
        ...step,
        state: (index === 0 ? 'working' : 'pending') as StepState,
      }))
    );

  const advance = (id: string) => {
    setSteps((prev) => {
      const next = prev.map<AgentStep>((step) =>
        step.id === id ? { ...step, state: 'done' as StepState } : step
      );
      const currentIndex = prev.findIndex((step) => step.id === id);
      if (currentIndex >= 0 && currentIndex < prev.length - 1) {
        next[currentIndex + 1] = {
          ...next[currentIndex + 1],
          state: 'working' as StepState,
        };
      }
      return next;
    });
  };

  return { steps, reset, advance };
}

function StepPill({ step }: { step: AgentStep }) {
  const colors: Record<StepState, string> = {
    pending: 'rgba(255,255,255,0.18)',
    working: 'linear-gradient(120deg, #4b5dff, #8c5bff)',
    done: 'rgba(75,93,255,0.25)',
  };
  const foreground: Record<StepState, string> = {
    pending: '#a4aec0',
    working: '#ffffff',
    done: '#c8cff5',
  };
  const icon: Record<StepState, string> = {
    pending: '●',
    working: '◐',
    done: '✔',
  };

  return (
    <div
      className="step-pill"
      style={{
        background: colors[step.state],
        border: '1px solid rgba(255,255,255,0.08)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.75rem 1rem',
        borderRadius: '999px',
        transition: 'all 0.3s ease',
      }}
    >
      <span style={{ color: foreground[step.state], fontSize: '0.85rem' }}>
        {icon[step.state]}
      </span>
      <span
        style={{
          color: foreground[step.state],
          fontSize: '0.85rem',
          letterSpacing: '0.02em',
        }}
      >
        {step.label}
      </span>
    </div>
  );
}

export default function HomePage() {
  const { steps, reset, advance } = useAgentSteps();
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const image = formData.get('image') as File | null;
    const prompt = (formData.get('prompt') as string | null)?.trim();

    if (!image || !prompt) {
      setError('Image aur prompt dono required hai.');
      return;
    }

    setError(null);
    setVideoUrl(null);
    reset();
    setIsGenerating(true);

    try {
      advance('ingest');
      await new Promise((resolve) => setTimeout(resolve, 400));
      advance('plan');
      await new Promise((resolve) => setTimeout(resolve, 400));

      const payload = new FormData();
      payload.append('image', image);
      payload.append('prompt', prompt);

      const response = await fetch('/api/generate', {
        method: 'POST',
        body: payload,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      advance('synthesize');
      await new Promise((resolve) => setTimeout(resolve, 400));

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      advance('render');
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : 'Kuch galat hua, please dobara try karein.'
      );
      setIsGenerating(false);
      return;
    }

    setIsGenerating(false);
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        padding: '4rem 1.5rem',
        maxWidth: '960px',
        margin: '0 auto',
      }}
    >
      <section
        style={{
          display: 'grid',
          gap: '2.5rem',
        }}
      >
        <header>
          <span
            style={{
              fontSize: '0.85rem',
              letterSpacing: '0.3em',
              textTransform: 'uppercase',
              color: '#8c96b3',
            }}
          >
            Agent Drishti
          </span>
          <h1
            style={{
              margin: '0.75rem 0 0',
              fontSize: '2.6rem',
              lineHeight: 1.1,
            }}
          >
            Aapki tasveer ko cinematic kahani mein badalna.
          </h1>
          <p
            style={{
              marginTop: '1.25rem',
              maxWidth: '640px',
              color: '#a8b2ce',
              lineHeight: 1.6,
            }}
          >
            Ek image aur chhota sa prompt dein. Agent Drishti motion cues plan karta hai,
            frames synthesize karta hai aur downloadable MP4 video bana deta hai.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          style={{
            background: 'var(--surface)',
            borderRadius: '1.5rem',
            padding: '2rem',
            border: '1px solid var(--border)',
            display: 'grid',
            gap: '1.75rem',
          }}
        >
          <div
            style={{
              display: 'grid',
              gap: '1rem',
            }}
          >
            <label
              style={{
                display: 'grid',
                gap: '0.75rem',
              }}
            >
              <span style={{ fontWeight: 600 }}>Tasveer upload karein</span>
              <input
                type="file"
                name="image"
                accept="image/png,image/jpeg"
                required
                style={{
                  padding: '0.75rem',
                  background: 'rgba(255,255,255,0.04)',
                  borderRadius: '0.75rem',
                  border: '1px dashed rgba(255,255,255,0.2)',
                  cursor: 'pointer',
                }}
              />
            </label>

            <label
              style={{
                display: 'grid',
                gap: '0.75rem',
              }}
            >
              <span style={{ fontWeight: 600 }}>Prompt likhein</span>
              <textarea
                name="prompt"
                required
                placeholder="Udaharan: Raat ka mausam, halka sa zoom-in aur neon glow"
                rows={4}
                style={{
                  resize: 'vertical',
                  padding: '1rem',
                  borderRadius: '0.75rem',
                  border: '1px solid rgba(255,255,255,0.08)',
                  background: 'rgba(255,255,255,0.05)',
                  color: 'inherit',
                  fontSize: '1rem',
                }}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={isGenerating}
            style={{
              background: isGenerating
                ? 'rgba(75,93,255,0.4)'
                : 'linear-gradient(120deg, #4b5dff 0%, #8c5bff 100%)',
              color: 'var(--accent-foreground)',
              padding: '0.95rem 1.5rem',
              borderRadius: '999px',
              border: 'none',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: isGenerating ? 'wait' : 'pointer',
              transition: 'opacity 0.3s ease',
              opacity: isGenerating ? 0.7 : 1,
            }}
          >
            {isGenerating ? 'Generating...' : 'Video banaiye'}
          </button>

          {error && (
            <p
              style={{
                margin: 0,
                padding: '0.75rem 1rem',
                background: 'rgba(255, 86, 86, 0.1)',
                color: '#ffb0b0',
                borderRadius: '0.75rem',
                border: '1px solid rgba(255, 86, 86, 0.25)',
              }}
            >
              {error}
            </p>
          )}
        </form>

        <section
          style={{
            display: 'grid',
            gap: '1rem',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.4rem' }}>Workflow timeline</h2>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            {steps.map((step) => (
              <StepPill key={step.id} step={step} />
            ))}
          </div>
        </section>

        {videoUrl && (
          <section
            style={{
              borderRadius: '1.5rem',
              padding: '2rem',
              border: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.02)',
              display: 'grid',
              gap: '1rem',
            }}
          >
            <h2 style={{ margin: 0 }}>Aapka rendered video taiyaar hai!</h2>
            <video
              src={videoUrl}
              controls
              style={{ width: '100%', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.1)' }}
            />
            <a
              href={videoUrl}
              download="drishti-motion.mp4"
              style={{
                justifySelf: 'start',
                padding: '0.65rem 1.2rem',
                borderRadius: '999px',
                background: 'rgba(75,93,255,0.2)',
                color: '#dbe1ff',
                border: '1px solid rgba(75,93,255,0.4)',
                fontWeight: 600,
              }}
            >
              Download MP4
            </a>
          </section>
        )}
      </section>
    </main>
  );
}
