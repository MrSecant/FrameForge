import React, { useState, useEffect, useCallback } from 'react'
import { Trash2, RefreshCw, Download, Film, Clock, CheckCircle2, AlertCircle, Loader } from 'lucide-react'
import { listJobs, deleteJob } from '../utils/api'

function timeAgo(ts) {
  if (!ts) return '—'
  const diff = (Date.now() / 1000) - ts
  if (diff < 60) return `${Math.round(diff)}s ago`
  if (diff < 3600) return `${Math.round(diff / 60)}m ago`
  if (diff < 86400) return `${Math.round(diff / 3600)}h ago`
  return `${Math.round(diff / 86400)}d ago`
}

const STATUS_CONFIG = {
  queued:     { icon: Clock,        color: 'var(--amber)',  label: 'Queued' },
  processing: { icon: Loader,       color: 'var(--accent)', label: 'Processing' },
  completed:  { icon: CheckCircle2, color: 'var(--green)',  label: 'Done' },
  failed:     { icon: AlertCircle,  color: 'var(--red)',    label: 'Failed' },
}

const MODEL_COLORS = {
  'cogvideox-5b':      '#7c6cfa',
  'cogvideox-1.5-5b':  '#9b8bff',
  'ltx-13b-distilled': '#4ade80',
  'wan-480p':          '#f59e0b',
  'wan-720p':          '#fb923c',
}

export default function HistoryPage() {
  const [jobs, setJobs]       = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await listJobs(50)
      setJobs(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // Auto-refresh if any job is still in-flight
  useEffect(() => {
    const active = jobs.some(j => j.status === 'queued' || j.status === 'processing')
    if (!active) return
    const t = setInterval(load, 3000)
    return () => clearInterval(t)
  }, [jobs, load])

  const handleDelete = async (e, jobId) => {
    e.stopPropagation()
    await deleteJob(jobId)
    setJobs(prev => prev.filter(j => j.id !== jobId))
    if (selected?.id === jobId) setSelected(null)
  }

  const stats = {
    total:      jobs.length,
    completed:  jobs.filter(j => j.status === 'completed').length,
    processing: jobs.filter(j => j.status === 'processing' || j.status === 'queued').length,
    failed:     jobs.filter(j => j.status === 'failed').length,
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>

      {/* Job list */}
      <div style={{
        width: 380, borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        overflowY: 'auto', flexShrink: 0,
      }}>
        {/* Header */}
        <div style={{
          padding: '28px 24px 20px',
          borderBottom: '1px solid var(--border)',
          position: 'sticky', top: 0,
          background: 'rgba(9,9,15,0.9)',
          backdropFilter: 'blur(16px)',
          zIndex: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h1 style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              fontSize: '1.4rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
            }}>History</h1>
            <button
              onClick={load}
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                borderRadius: 8, padding: 8, cursor: 'pointer',
                color: 'var(--text-2)', display: 'flex',
                transition: 'all 0.15s',
              }}
              title="Refresh"
            >
              <RefreshCw size={15} style={{ animation: loading ? 'spin-slow 0.8s linear infinite' : 'none' }} />
            </button>
          </div>

          {/* Stats row */}
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { label: 'Total',  value: stats.total,      color: 'var(--text-2)' },
              { label: 'Done',   value: stats.completed,  color: 'var(--green)' },
              { label: 'Active', value: stats.processing, color: 'var(--accent-2)' },
              { label: 'Failed', value: stats.failed,     color: 'var(--red)' },
            ].map(({ label, value, color }) => (
              <div key={label} style={{
                flex: 1, padding: '8px 10px', borderRadius: 8,
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                textAlign: 'center',
              }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, color }}>{value}</div>
                <div style={{ fontSize: '0.62rem', fontFamily: 'var(--font-mono)', color: 'var(--text-3)', marginTop: 1 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* List */}
        <div style={{ flex: 1, padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {loading && jobs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-3)' }}>
              <Loader size={24} style={{ animation: 'spin-slow 1s linear infinite', margin: '0 auto 12px' }} />
              <div style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>Loading…</div>
            </div>
          ) : jobs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <Film size={32} color="var(--text-3)" style={{ margin: '0 auto 12px' }} />
              <div style={{ fontSize: '0.85rem', color: 'var(--text-3)', fontFamily: 'var(--font-display)' }}>No generations yet</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-3)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                Head to Generate to create your first video
              </div>
            </div>
          ) : (
            jobs.map(job => {
              const s = STATUS_CONFIG[job.status] || STATUS_CONFIG.queued
              const Icon = s.icon
              const isSelected = selected?.id === job.id
              const modelColor = MODEL_COLORS[job.model] || 'var(--accent)'

              return (
                <div
                  key={job.id}
                  onClick={() => setSelected(isSelected ? null : job)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                    background: isSelected ? 'rgba(124,108,250,0.06)' : 'var(--surface-2)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    display: 'flex', gap: 12, alignItems: 'flex-start',
                    animation: 'fade-up 0.3s ease forwards',
                  }}
                  onMouseEnter={e => { if (!isSelected) e.currentTarget.style.borderColor = 'var(--border-2)' }}
                  onMouseLeave={e => { if (!isSelected) e.currentTarget.style.borderColor = 'var(--border)' }}
                >
                  {/* Thumbnail */}
                  <div style={{
                    width: 52, height: 52, borderRadius: 8, flexShrink: 0,
                    overflow: 'hidden', background: 'var(--surface-3)',
                    border: '1px solid var(--border)',
                    position: 'relative',
                  }}>
                    {job.image_url && (
                      <img src={job.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                    {job.status === 'processing' && (
                      <div style={{
                        position: 'absolute', inset: 0,
                        background: 'rgba(9,9,15,0.6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <div style={{
                          width: 16, height: 16, borderRadius: '50%',
                          border: '2px solid rgba(124,108,250,0.3)',
                          borderTopColor: 'var(--accent)',
                          animation: 'spin-slow 0.8s linear infinite',
                        }} />
                      </div>
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    {/* Top row */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div className="status-dot" style={{
                          background: s.color, boxShadow: `0 0 6px ${s.color}`,
                          width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
                          animation: job.status === 'processing' ? 'pulse-glow 1.5s ease infinite' : 'none',
                        }} />
                        <span style={{
                          fontSize: '0.68rem', fontFamily: 'var(--font-mono)',
                          color: s.color,
                        }}>{s.label}</span>
                      </div>
                      <button
                        onClick={e => handleDelete(e, job.id)}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--text-3)', padding: 2, opacity: 0,
                          transition: 'opacity 0.15s',
                        }}
                        className="delete-btn"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>

                    {/* Prompt */}
                    <div style={{
                      fontSize: '0.78rem', color: 'var(--text-2)',
                      lineHeight: 1.4,
                      overflow: 'hidden', textOverflow: 'ellipsis',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                      marginBottom: 6,
                    }}>
                      {job.prompt}
                    </div>

                    {/* Bottom row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{
                        fontSize: '0.62rem', fontFamily: 'var(--font-mono)',
                        background: modelColor + '18',
                        color: modelColor,
                        border: `1px solid ${modelColor}33`,
                        padding: '1px 6px', borderRadius: 4,
                      }}>{job.model}</span>
                      <span style={{ fontSize: '0.62rem', color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>
                        {timeAgo(job.created_at)}
                      </span>
                      {job.duration_seconds && (
                        <span style={{ fontSize: '0.62rem', color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>
                          ⏱ {job.duration_seconds}s
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Detail panel */}
      <div style={{ flex: 1, padding: '40px 36px', overflowY: 'auto' }}>
        {!selected ? (
          <div style={{
            height: '100%', display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 12,
          }}>
            <Film size={40} color="var(--text-3)" />
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', color: 'var(--text-3)' }}>
              Select a job to preview
            </div>
          </div>
        ) : (
          <DetailPanel job={selected} onDelete={async (id) => {
            await deleteJob(id)
            setJobs(prev => prev.filter(j => j.id !== id))
            setSelected(null)
          }} />
        )}
      </div>

      <style>{`
        .delete-btn { opacity: 0 !important; }
        div:hover > .delete-btn,
        div:hover .delete-btn { opacity: 1 !important; }
      `}</style>
    </div>
  )
}

function DetailPanel({ job, onDelete }) {
  const s = STATUS_CONFIG[job.status] || STATUS_CONFIG.queued
  const modelColor = MODEL_COLORS[job.model] || 'var(--accent)'

  return (
    <div style={{ maxWidth: 700, animation: 'fade-up 0.35s ease forwards' }}>
      {/* Status banner */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 24, flexWrap: 'wrap', gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: s.color + '18',
            border: `1px solid ${s.color}33`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <s.icon size={16} color={s.color} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>
              {s.label}
            </div>
            <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: 'var(--text-3)' }}>
              {job.id.slice(0, 12)}…
            </div>
          </div>
        </div>
        <button
          onClick={() => onDelete(job.id)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '7px 14px', borderRadius: 8,
            background: 'rgba(248,113,113,0.08)',
            border: '1px solid rgba(248,113,113,0.2)',
            color: 'var(--red)', cursor: 'pointer',
            fontSize: '0.75rem', fontFamily: 'var(--font-mono)',
            transition: 'all 0.15s',
          }}
        >
          <Trash2 size={13} /> Delete
        </button>
      </div>

      {/* Video output */}
      {job.status === 'completed' && job.output_url && (
        <div style={{ marginBottom: 24, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border)', background: '#000', position: 'relative' }}>
          <video src={job.output_url} controls loop autoPlay muted style={{ width: '100%', maxHeight: 420, display: 'block' }} />
          <a
            href={job.output_url}
            download
            style={{
              position: 'absolute', bottom: 12, right: 12,
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 8,
              background: 'rgba(9,9,15,0.85)',
              border: '1px solid var(--border)',
              color: 'var(--text)', textDecoration: 'none',
              fontSize: '0.75rem', fontFamily: 'var(--font-display)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <Download size={13} /> Download MP4
          </a>
        </div>
      )}

      {/* Input image */}
      {job.image_url && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-3)', marginBottom: 8, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Input Image
          </div>
          <img src={job.image_url} alt="Input" style={{ borderRadius: 10, maxWidth: 300, maxHeight: 200, objectFit: 'cover', border: '1px solid var(--border)' }} />
        </div>
      )}

      {/* Metadata grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {[
          { label: 'Model', value: job.model, color: modelColor },
          { label: 'Status', value: job.status, color: s.color },
          { label: 'Duration', value: job.duration_seconds ? `${job.duration_seconds}s` : '—' },
          { label: 'Created', value: timeAgo(job.created_at) },
        ].map(({ label, value, color }) => (
          <div key={label} style={{
            padding: '12px 14px', borderRadius: 10,
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
          }}>
            <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: 'var(--text-3)', marginBottom: 4, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</div>
            <div style={{ fontSize: '0.85rem', fontFamily: 'var(--font-mono)', color: color || 'var(--text-2)', fontWeight: 500 }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Prompt */}
      <div style={{ marginTop: 12, padding: '14px 16px', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
        <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: 'var(--text-3)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Prompt</div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-2)', lineHeight: 1.6 }}>{job.prompt}</div>
      </div>

      {/* Error */}
      {job.status === 'failed' && job.error && (
        <div style={{ marginTop: 12, padding: '14px 16px', borderRadius: 10, background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.2)' }}>
          <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: 'var(--red)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Error</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--red)', lineHeight: 1.6, fontFamily: 'var(--font-mono)' }}>{job.error}</div>
        </div>
      )}
    </div>
  )
}
