import React from 'react'

// ─────────────────────────────────────────────────────────────────────────────
// Model definitions
// group    : display grouping in the UI
// id       : must match MODEL_REGISTRY keys in backend/main.py
// ─────────────────────────────────────────────────────────────────────────────
const MODEL_GROUPS = [
  {
    group: 'CogVideoX',
    color: '#7c6cfa',
    models: [
      {
        id: 'cogvideox-5b',
        name: 'CogVideoX 5B',
        badge: 'Cinematic',
        desc: 'THUDM CogVideoX 5B I2V. Strong prompt adherence, cinematic quality.',
        fps: '8 fps', frames: '49', res: '480p',
      },
      {
        id: 'cogvideox-1.5-5b',
        name: 'CogVideoX 1.5-5B',
        badge: 'Enhanced',
        desc: 'THUDM CogVideoX 1.5-5B I2V. Higher resolution (1360×768), smoother motion.',
        fps: '16 fps', frames: '81', res: '768p',
      },
    ],
  },
  {
    group: 'LTX-Video',
    color: '#4ade80',
    models: [
      {
        id: 'ltx-13b-distilled',
        name: 'LTX 13B Distilled',
        badge: 'Fast',
        desc: 'Lightricks LTX-Video 13B distilled. Real-time capable, fluid motion.',
        fps: '24 fps', frames: '121', res: '480p',
      },
    ],
  },
  {
    group: 'Wan 2.1',
    color: '#f59e0b',
    models: [
      {
        id: 'wan-480p',
        name: 'Wan 2.1  480P',
        badge: 'Detail',
        desc: 'Wan-AI 14B I2V 480P. Exceptional temporal consistency. ~18 GB VRAM.',
        fps: '16 fps', frames: '81', res: '480p',
      },
      {
        id: 'wan-720p',
        name: 'Wan 2.1  720P',
        badge: 'HQ',
        desc: 'Wan-AI 14B I2V 720P. Highest resolution output. ~24 GB VRAM.',
        fps: '16 fps', frames: '81', res: '720p',
      },
    ],
  },
]

// Flatten for external consumers (e.g. HistoryPage color lookup)
export const MODELS = MODEL_GROUPS.flatMap(g =>
  g.models.map(m => ({ ...m, groupColor: g.color }))
)

export default function ModelSelector({ selected, onChange }) {
  return (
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
        Generation Model
      </label>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {MODEL_GROUPS.map(({ group, color, models }) => (
          <div key={group}>
            {/* Group label */}
            <div style={{
              fontSize: '0.65rem',
              fontFamily: 'var(--font-mono)',
              color,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              marginBottom: 6,
              paddingLeft: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}>
              <div style={{
                width: 6, height: 6, borderRadius: '50%',
                background: color, boxShadow: `0 0 6px ${color}`,
              }} />
              {group}
            </div>

            {/* Model cards within group */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {models.map(m => {
                const active = selected === m.id
                return (
                  <button
                    key={m.id}
                    onClick={() => onChange(m.id)}
                    className={`model-pill ${active ? 'active' : ''}`}
                    style={{
                      display: 'flex', alignItems: 'flex-start', gap: 10,
                      padding: '10px 12px', borderRadius: 10,
                      textAlign: 'left', width: '100%',
                      borderColor: active ? color : undefined,
                      background: active ? `${color}14` : undefined,
                      boxShadow: active ? `0 0 0 1px ${color}, 0 0 14px ${color}44` : undefined,
                    }}
                  >
                    {/* Left accent bar */}
                    <div style={{
                      width: 3, borderRadius: 2, alignSelf: 'stretch', flexShrink: 0,
                      background: active ? color : 'var(--border-2)',
                      transition: 'background 0.2s',
                    }} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      {/* Name row */}
                      <div style={{
                        display: 'flex', alignItems: 'center',
                        justifyContent: 'space-between', marginBottom: 3,
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '0.85rem', fontWeight: 700,
                            color: active ? 'var(--text)' : 'var(--text-2)',
                          }}>
                            {m.name}
                          </span>
                          <span style={{
                            fontSize: '0.6rem', fontFamily: 'var(--font-mono)',
                            padding: '1px 7px', borderRadius: 99,
                            background: active ? `${color}22` : 'var(--surface-3)',
                            color: active ? color : 'var(--text-3)',
                            border: `1px solid ${active ? color + '44' : 'var(--border)'}`,
                            transition: 'all 0.2s',
                          }}>
                            {m.badge}
                          </span>
                        </div>
                      </div>

                      {/* Description */}
                      <div style={{
                        fontSize: '0.72rem', color: 'var(--text-3)',
                        lineHeight: 1.45, marginBottom: 7,
                      }}>
                        {m.desc}
                      </div>

                      {/* Specs row */}
                      <div style={{ display: 'flex', gap: 12 }}>
                        {[
                          { label: 'FPS',    value: m.fps    },
                          { label: 'FRAMES', value: m.frames },
                          { label: 'RES',    value: m.res    },
                        ].map(({ label, value }) => (
                          <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <span style={{ fontSize: '0.56rem', color: 'var(--text-3)', letterSpacing: '0.06em' }}>
                              {label}
                            </span>
                            <span style={{
                              fontSize: '0.7rem', fontFamily: 'var(--font-mono)',
                              color: active ? color : 'var(--text-2)',
                            }}>
                              {value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
