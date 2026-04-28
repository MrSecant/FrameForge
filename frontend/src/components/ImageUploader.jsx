import React, { useRef, useState } from 'react'
import { Upload, ImageIcon, X } from 'lucide-react'

export default function ImageUploader({ value, onChange }) {
  const inputRef = useRef()
  const [dragging, setDragging] = useState(false)

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    const url = URL.createObjectURL(file)
    onChange({ file, url })
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }

  const clear = (e) => {
    e.stopPropagation()
    onChange(null)
    if (inputRef.current) inputRef.current.value = ''
  }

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
        Input Image
      </label>

      <div
        onClick={() => !value && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        style={{
          position: 'relative',
          borderRadius: 14,
          border: `2px dashed ${dragging ? 'var(--accent)' : value ? 'var(--border-2)' : 'var(--border)'}`,
          background: dragging ? 'rgba(124,108,250,0.06)' : value ? 'transparent' : 'var(--surface-2)',
          cursor: value ? 'default' : 'pointer',
          overflow: 'hidden',
          transition: 'all 0.2s ease',
          minHeight: value ? 'auto' : 160,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {value ? (
          <>
            <img
              src={value.url}
              alt="Input"
              style={{
                width: '100%',
                maxHeight: 280,
                objectFit: 'cover',
                display: 'block',
                borderRadius: 12,
              }}
            />
            <button
              onClick={clear}
              style={{
                position: 'absolute', top: 8, right: 8,
                background: 'rgba(9,9,15,0.8)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                color: 'var(--text)',
                cursor: 'pointer',
                padding: 6,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backdropFilter: 'blur(8px)',
              }}
            >
              <X size={14} />
            </button>
            <div style={{
              position: 'absolute', bottom: 8, left: 8,
              background: 'rgba(9,9,15,0.8)',
              border: '1px solid var(--border)',
              borderRadius: 6, padding: '3px 8px',
              fontSize: '0.65rem', fontFamily: 'var(--font-mono)',
              color: 'var(--text-2)', backdropFilter: 'blur(8px)',
            }}>
              {value.file.name.length > 24 ? value.file.name.slice(0, 24) + '…' : value.file.name}
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '32px 24px' }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: 'var(--surface-3)',
              border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 12px',
            }}>
              {dragging ? <Upload size={22} color="var(--accent)" /> : <ImageIcon size={22} color="var(--text-3)" />}
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', color: 'var(--text-2)', marginBottom: 4 }}>
              {dragging ? 'Drop to upload' : 'Upload image'}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>
              PNG, JPG, WEBP — drag & drop or click
            </div>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFile(e.target.files[0])}
      />
    </div>
  )
}
