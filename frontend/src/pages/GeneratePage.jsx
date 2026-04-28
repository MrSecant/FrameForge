import React, { useState } from 'react'
import { Wand2, Sparkles, ArrowRight } from 'lucide-react'
import ModelSelector from '../components/ModelSelector'
import ImageUploader from '../components/ImageUploader'
import AdvancedSettings from '../components/AdvancedSettings'
import JobStatus from '../components/JobStatus'
import { generateVideo } from '../utils/api'

const EXAMPLE_PROMPTS = [
  'A majestic eagle soaring through golden clouds at sunset, cinematic slow motion',
  'Ocean waves crashing on rocky shore, dramatic lighting, photorealistic',
  'Cherry blossoms falling gently in a Japanese garden, soft wind',
  'A futuristic city skyline at night with neon lights reflecting on wet streets',
  'A lone wolf howling at the full moon on a misty mountain ridge',
]

const DEFAULT_SETTINGS = {
  num_inference_steps: 50,
  guidance_scale: 6.0,
  seed: 42,
  num_frames: 49,
}

export default function GeneratePage() {
  const [model, setModel] = useState('cogvideox-5b')
  const [image, setImage] = useState(null)
  const [prompt, setPrompt] = useState('')
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [jobId, setJobId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const canGenerate = image && prompt.trim().length > 3 && !loading

  const handleGenerate = async () => {
    if (!canGenerate) return
    setLoading(true)
    setError(null)
    setJobId(null)

    try {
      const fd = new FormData()
      fd.append('image', image.file)
      fd.append('prompt', prompt.trim())
      fd.append('model', model)
      fd.append('num_inference_steps', settings.num_inference_steps)
      fd.append('guidance_scale', settings.guidance_scale)
      fd.append('seed', settings.seed)
      fd.append('num_frames', settings.num_frames)
      fd.append('fps', model === 'cogvideox' ? 8 : model === 'ltx-video' ? 24 : 16)

      const { data } = await generateVideo(fd)
      setJobId(data.job_id)
    } catch (e) {
      setError(e.response?.data?.detail || e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Left panel — controls */}
      <div style={{
        width: 380,
        borderRight: '1px solid var(--border)',
        padding: '32px 24px',
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
        overflowY: 'auto',
        flexShrink: 0,
      }}>
        {/* Header */}
        <div>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.6rem',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: 'var(--text)',
            margin: 0,
            marginBottom: 6,
            lineHeight: 1.1,
          }}>
            Image to{' '}
            <span style={{
              background: 'linear-gradient(135deg, var(--accent), #c084fc)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>Video</span>
          </h1>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-3)', lineHeight: 1.6 }}>
            Transform any image into a stunning video using offline AI models.
          </p>
        </div>

        <div className="divider" />

        {/* Model selector */}
        <ModelSelector selected={model} onChange={setModel} />

        <div className="divider" />

        {/* Image uploader */}
        <ImageUploader value={image} onChange={setImage} />

        {/* Prompt */}
        <div>
          <label style={{
            display: 'block',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            color: 'var(--text-3)',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            marginBottom: 12,
          }}>
            Motion Prompt
          </label>
          <textarea
            className="input-field"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="Describe the motion, atmosphere, and style of your video…"
            rows={4}
            style={{
              width: '100%',
              borderRadius: 10,
              padding: '12px 14px',
              fontSize: '0.85rem',
              lineHeight: 1.6,
              resize: 'vertical',
              minHeight: 100,
            }}
          />
          <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {EXAMPLE_PROMPTS.slice(0, 3).map((p, i) => (
              <button
                key={i}
                onClick={() => setPrompt(p)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-3)',
                  fontSize: '0.68rem',
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 160,
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--text-2)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-3)' }}
              >
                {p.slice(0, 28)}…
              </button>
            ))}
          </div>
        </div>

        {/* Advanced settings */}
        <AdvancedSettings model={model} settings={settings} onChange={setSettings} />

        {/* Error */}
        {error && (
          <div style={{
            padding: '10px 14px',
            borderRadius: 8,
            background: 'rgba(248,113,113,0.08)',
            border: '1px solid rgba(248,113,113,0.2)',
            fontSize: '0.78rem',
            color: 'var(--red)',
            fontFamily: 'var(--font-mono)',
            lineHeight: 1.5,
          }}>
            {error}
          </div>
        )}

        {/* Generate button */}
        <button
          className="btn-accent"
          onClick={handleGenerate}
          disabled={!canGenerate}
          style={{
            width: '100%',
            padding: '14px 20px',
            borderRadius: 12,
            fontSize: '0.95rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          {loading ? (
            <>
              <div style={{
                width: 16, height: 16, borderRadius: '50%',
                border: '2px solid rgba(255,255,255,0.3)',
                borderTopColor: 'white',
                animation: 'spin-slow 0.8s linear infinite',
              }} />
              Submitting…
            </>
          ) : (
            <>
              <Wand2 size={16} />
              Generate Video
              <ArrowRight size={14} />
            </>
          )}
        </button>
      </div>

      {/* Right panel — output */}
      <div style={{
        flex: 1,
        padding: '40px 32px',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        overflowY: 'auto',
      }}>
        {!jobId ? (
          <EmptyState />
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Sparkles size={16} color="var(--accent)" />
              <h2 style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontSize: '1.1rem',
                fontWeight: 700,
                color: 'var(--text)',
              }}>Generation Output</h2>
            </div>
            <JobStatus jobId={jobId} />
          </>
        )}
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
      padding: 40,
    }}>
      {/* Animated orb */}
      <div style={{ position: 'relative', marginBottom: 8 }}>
        <div style={{
          width: 120, height: 120,
          borderRadius: '50%',
          background: 'radial-gradient(circle at 40% 40%, rgba(124,108,250,0.3), rgba(124,108,250,0.05))',
          border: '1px solid rgba(124,108,250,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: 'float 4s ease-in-out infinite',
        }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: 'radial-gradient(circle at 40% 40%, rgba(124,108,250,0.5), rgba(80,60,180,0.3))',
            border: '1px solid rgba(124,108,250,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Wand2 size={28} color="var(--accent-2)" />
          </div>
        </div>
        {/* Orbit ring */}
        <div style={{
          position: 'absolute', inset: -16,
          borderRadius: '50%',
          border: '1px dashed rgba(124,108,250,0.2)',
          animation: 'spin-slow 12s linear infinite',
        }} />
        <div style={{
          position: 'absolute', inset: -30,
          borderRadius: '50%',
          border: '1px dashed rgba(124,108,250,0.08)',
          animation: 'spin-slow 20s linear infinite reverse',
        }} />
      </div>

      <div style={{
        textAlign: 'center',
        maxWidth: 360,
      }}>
        <h3 style={{
          fontFamily: 'var(--font-display)',
          fontSize: '1.3rem',
          fontWeight: 700,
          color: 'var(--text)',
          marginBottom: 8,
          letterSpacing: '-0.02em',
        }}>
          Ready to create
        </h3>
        <p style={{
          fontSize: '0.85rem',
          color: 'var(--text-3)',
          lineHeight: 1.7,
          margin: 0,
        }}>
          Upload an image, write your prompt, and choose a model to transform your photo into a dynamic AI video.
        </p>
      </div>

      {/* Feature pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
        {['CogVideoX 5B', 'CogVideoX 1.5-5B', 'LTX 13B', 'Wan 480P', 'Wan 720P'].map(m => (
          <div key={m} style={{
            padding: '5px 12px', borderRadius: 99,
            border: '1px solid var(--border)',
            background: 'var(--surface-2)',
            fontSize: '0.72rem', fontFamily: 'var(--font-mono)',
            color: 'var(--text-3)',
          }}>{m}</div>
        ))}
      </div>
    </div>
  )
}
