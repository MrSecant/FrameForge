import React, { useState } from 'react'
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react'

export default function AdvancedSettings({ model, settings, onChange }) {
  const [open, setOpen] = useState(false)

  const sliders = [
    {
      key: 'num_inference_steps',
      label: 'Inference Steps',
      min: 10, max: 100, step: 5,
      hint: 'More steps = higher quality but slower',
    },
    {
      key: 'guidance_scale',
      label: 'Guidance Scale',
      min: 1.0, max: 15.0, step: 0.5,
      hint: 'Higher = follows prompt more strictly',
    },
    {
      key: 'seed',
      label: 'Seed',
      min: 0, max: 99999, step: 1,
      hint: 'Set seed for reproducibility',
    },
  ]

  if (model === 'cogvideox') {
    sliders.push({
      key: 'num_frames',
      label: 'Num Frames',
      min: 9, max: 49, step: 8,
      hint: 'Number of frames to generate',
    })
  }

  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--text-3)', padding: 0, fontFamily: 'var(--font-mono)',
          fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase',
          transition: 'color 0.15s',
        }}
        onMouseEnter={e => e.currentTarget.style.color = 'var(--text-2)'}
        onMouseLeave={e => e.currentTarget.style.color = 'var(--text-3)'}
      >
        <SlidersHorizontal size={12} />
        Advanced Settings
        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </button>

      {open && (
        <div style={{
          marginTop: 16,
          padding: 16,
          borderRadius: 12,
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column', gap: 16,
          animation: 'fade-up 0.2s ease forwards',
        }}>
          {sliders.map(({ key, label, min, max, step, hint }) => (
            <div key={key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <label style={{
                  fontSize: '0.75rem', fontFamily: 'var(--font-mono)',
                  color: 'var(--text-2)',
                }}>{label}</label>
                <span style={{
                  fontSize: '0.75rem', fontFamily: 'var(--font-mono)',
                  color: 'var(--accent-2)',
                  background: 'rgba(124,108,250,0.1)',
                  padding: '1px 8px', borderRadius: 4,
                  border: '1px solid rgba(124,108,250,0.2)',
                }}>{settings[key]}</span>
              </div>
              <input
                type="range"
                min={min} max={max} step={step}
                value={settings[key] ?? min}
                onChange={e => onChange({ ...settings, [key]: key === 'guidance_scale' ? parseFloat(e.target.value) : parseInt(e.target.value) })}
                style={{
                  width: '100%',
                  accentColor: 'var(--accent)',
                  cursor: 'pointer',
                }}
              />
              <div style={{ fontSize: '0.65rem', color: 'var(--text-3)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                {hint}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
