import React, { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { Sparkles, History, Cpu, Zap, Menu, X } from 'lucide-react'
import { getHealth } from '../utils/api'

export default function Layout({ children }) {
  const [health, setHealth] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    getHealth().then(r => setHealth(r.data)).catch(() => {})
  }, [])

  const navItems = [
    { to: '/', icon: Sparkles, label: 'Generate' },
    { to: '/history', icon: History, label: 'History' },
  ]

  return (
    <div style={{ display: 'flex', minHeight: '100vh', position: 'relative' }}>
      {/* Background blobs */}
      <div className="bg-blob" style={{
        width: 600, height: 600,
        background: 'radial-gradient(circle, rgba(124,108,250,0.12) 0%, transparent 70%)',
        top: -100, left: -100,
      }} />
      <div className="bg-blob" style={{
        width: 400, height: 400,
        background: 'radial-gradient(circle, rgba(100,60,200,0.08) 0%, transparent 70%)',
        bottom: 0, right: 200,
      }} />

      {/* Sidebar */}
      <aside style={{
        width: 220,
        minHeight: '100vh',
        borderRight: '1px solid var(--border)',
        background: 'rgba(9,9,15,0.95)',
        backdropFilter: 'blur(20px)',
        position: 'fixed',
        top: 0, left: 0, bottom: 0,
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        padding: '28px 16px',
        transform: mobileOpen ? 'translateX(0)' : undefined,
      }}>
        {/* Logo */}
        <div style={{ marginBottom: 40, paddingLeft: 8 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4
          }}>
            <div style={{
              width: 32, height: 32,
              background: 'linear-gradient(135deg, var(--accent), #c084fc)',
              borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Zap size={16} color="white" />
            </div>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.2rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--text)',
            }}>FrameForge</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-3)', fontFamily: 'var(--font-mono)', paddingLeft: 42 }}>
            AI Video Studio
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 10,
                textDecoration: 'none',
                fontFamily: 'var(--font-display)',
                fontSize: '0.88rem',
                fontWeight: isActive ? 600 : 400,
                color: isActive ? 'var(--accent-2)' : 'var(--text-2)',
                background: isActive ? 'rgba(124,108,250,0.1)' : 'transparent',
                border: isActive ? '1px solid rgba(124,108,250,0.2)' : '1px solid transparent',
                transition: 'all 0.15s ease',
              })}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* GPU Status */}
        <div style={{
          padding: '12px 12px',
          borderRadius: 10,
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Cpu size={13} color="var(--text-3)" />
            <span style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-3)' }}>
              DEVICE
            </span>
          </div>
          {health ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: health.cuda_available ? 'var(--green)' : 'var(--amber)',
                  boxShadow: health.cuda_available ? '0 0 6px var(--green)' : '0 0 6px var(--amber)',
                }} />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>
                  {health.cuda_available ? 'CUDA' : 'CPU'}
                </span>
              </div>
              {health.device && (
                <div style={{ fontSize: '0.65rem', color: 'var(--text-3)', marginTop: 3, fontFamily: 'var(--font-mono)', lineHeight: 1.3 }}>
                  {health.device.length > 24 ? health.device.slice(0, 24) + '…' : health.device}
                </div>
              )}
            </>
          ) : (
            <div style={{ fontSize: '0.72rem', color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>connecting…</div>
          )}
        </div>
      </aside>

      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(o => !o)}
        style={{
          position: 'fixed', top: 16, left: 16, zIndex: 200,
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
          borderRadius: 8, padding: 8, cursor: 'pointer', color: 'var(--text)',
          display: 'none',
        }}
        className="mobile-menu-btn"
      >
        {mobileOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      {/* Main content */}
      <main style={{
        flex: 1,
        marginLeft: 220,
        minHeight: '100vh',
        position: 'relative',
        zIndex: 1,
      }}>
        {children}
      </main>

      <style>{`
        @media (max-width: 768px) {
          aside { transform: translateX(-100%); transition: transform 0.3s ease; }
          main { margin-left: 0 !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </div>
  )
}
