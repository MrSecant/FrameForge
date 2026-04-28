import React from 'react'
import { Download, AlertCircle, Clock, CheckCircle2, Loader } from 'lucide-react'
import { useJobPolling } from '../hooks/useJobPolling'

function StatusIcon({ status }) {
  if (status === 'queued') return <Clock size={16} color="var(--amber)" />
  if (status === 'processing') return <Loader size={16} color="var(--accent)" className="animate-spin-slow" />
  if (status === 'completed') return <CheckCircle2 size={16} color="var(--green)" />
  if (status === 'failed') return <AlertCircle size={16} color="var(--red)" />
  return null
}

function StatusLabel({ status }) {
  const map = {
    queued: { label: 'Queued', color: 'var(--amber)' },
    processing: { label: 'Generating…', color: 'var(--accent-2)' },
    completed: { label: 'Complete', color: 'var(--green)' },
    failed: { label: 'Failed', color: 'var(--red)' },
  }
  const s = map[status] || { label: status, color: 'var(--text-2)' }
  return (
    <span style={{ color: s.color, fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
      {s.label}
    </span>
  )
}

export default function JobStatus({ jobId }) {
  const { job, error } = useJobPolling(jobId)

  if (error) return (
    <div style={{ padding: 16, background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: 12, color: 'var(--red)', fontSize: '0.8rem' }}>
      Polling error: {error}
    </div>
  )

  if (!job) return (
    <div style={{ padding: 20, textAlign: 'center' }}>
      <Loader size={20} className="animate-spin-slow" style={{ color: 'var(--text-3)', margin: '0 auto' }} />
    </div>
  )

  return (
    <div style={{
      borderRadius: 14,
      border: '1px solid var(--border)',
      background: 'var(--surface-2)',
      overflow: 'hidden',
      animation: 'fade-up 0.4s ease forwards',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <StatusIcon status={job.status} />
          <StatusLabel status={job.status} />
        </div>
        <div style={{
          fontSize: '0.65rem', fontFamily: 'var(--font-mono)',
          color: 'var(--text-3)', background: 'var(--surface-3)',
          padding: '2px 8px', borderRadius: 6, border: '1px solid var(--border)',
        }}>
          {job.model}
        </div>
      </div>

      {/* Progress bar for processing */}
      {job.status === 'processing' && (
        <div style={{ height: 2, background: 'var(--surface-3)', position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', left: 0, top: 0, bottom: 0,
            background: 'linear-gradient(90deg, var(--accent), var(--accent-2))',
            animation: 'progress-bar 60s ease-out forwards',
            boxShadow: '0 0 8px var(--accent-glow)',
          }} />
        </div>
      )}

      {/* Completed video */}
      {job.status === 'completed' && job.output_url && (
        <div style={{ position: 'relative' }}>
          <video
            src={job.output_url}
            controls
            loop
            autoPlay
            muted
            style={{ width: '100%', display: 'block', maxHeight: 400, background: '#000' }}
          />
          <a
            href={job.output_url}
            download={`video_${jobId}.mp4`}
            style={{
              position: 'absolute', bottom: 12, right: 12,
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 8,
              background: 'rgba(9,9,15,0.85)',
              border: '1px solid var(--border)',
              color: 'var(--text)', textDecoration: 'none',
              fontSize: '0.75rem', fontFamily: 'var(--font-display)',
              backdropFilter: 'blur(12px)',
              transition: 'all 0.15s',
            }}
          >
            <Download size={13} />
            Download
          </a>
        </div>
      )}

      {/* Failed state */}
      {job.status === 'failed' && (
        <div style={{ padding: 16 }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--red)', fontFamily: 'var(--font-mono)', lineHeight: 1.5 }}>
            {job.error || 'Unknown error'}
          </div>
        </div>
      )}

      {/* Queued / processing */}
      {(job.status === 'queued' || job.status === 'processing') && (
        <div style={{ padding: '20px 16px', textAlign: 'center' }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'var(--surface-3)',
            border: '1px solid var(--border)',
            margin: '0 auto 12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            position: 'relative',
          }}>
            <div style={{
              position: 'absolute', inset: -4,
              borderRadius: '50%',
              border: '2px solid transparent',
              borderTopColor: 'var(--accent)',
              animation: 'spin-slow 1.5s linear infinite',
            }} />
            <Loader size={22} color="var(--text-3)" />
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-2)', fontFamily: 'var(--font-display)', marginBottom: 4 }}>
            {job.status === 'queued' ? 'Waiting for GPU…' : 'Synthesizing frames…'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>
            This may take a few minutes
          </div>
        </div>
      )}

      {/* Footer meta */}
      <div style={{
        padding: '10px 16px',
        borderTop: '1px solid var(--border)',
        display: 'flex', gap: 16, flexWrap: 'wrap',
      }}>
        {job.duration_seconds && (
          <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: 'var(--text-3)' }}>
            ⏱ {job.duration_seconds}s
          </div>
        )}
        <div style={{
          fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: 'var(--text-3)',
          flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          "{job.prompt?.slice(0, 60)}{job.prompt?.length > 60 ? '…' : ''}"
        </div>
      </div>
    </div>
  )
}
