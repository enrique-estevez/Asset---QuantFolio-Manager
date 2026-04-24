"use client"

import React, { useState, useCallback } from 'react'
import { Upload, Image as ImageIcon, CheckCircle, RefreshCw, Zap, X } from 'lucide-react'

export default function PortfolioScanner() {
  const [files, setFiles] = useState<File[]>([])
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [previews, setPreviews] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || [])
    if (!selected.length) return
    setFiles(selected)
    setResult(null)
    setError(null)

    const readers = selected.map(f => new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.readAsDataURL(f)
    }))
    Promise.all(readers).then(setPreviews)
  }

  const removeFile = (idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx))
    setPreviews(prev => prev.filter((_, i) => i !== idx))
  }

  const handleUpload = async () => {
    if (!files.length) return
    setScanning(true)
    setError(null)

    const formData = new FormData()
    // Backend expects the field name "files" (plural) with multiple entries
    files.forEach(f => formData.append('files', f))

    try {
      const response = await fetch('http://localhost:8000/api/v1/scanner/upload', {
        method: 'POST',
        body: formData
      })
      if (!response.ok) {
        const errText = await response.text()
        throw new Error(`Server error ${response.status}: ${errText}`)
      }
      const data = await response.json()
      setResult(data)
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Connection error. Is the backend running?')
    } finally {
      setScanning(false)
    }
  }

  const reset = () => {
    setFiles([])
    setPreviews([])
    setResult(null)
    setError(null)
  }

  return (
    <div className="card" style={{ maxWidth: '800px', margin: '2rem auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Zap size={22} style={{ color: 'var(--primary)' }} />
        <h3 style={{ margin: 0 }}>Portfolio Scanner</h3>
      </div>
      <p style={{ color: 'var(--muted)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
        Extracción automática de posiciones a partir de imágenes usando IA de visión avanzada (Gemma 3).
      </p>

      {/* Drop Zone */}
      {!result && (
        <>
          <div
            style={{
              border: '2px dashed var(--border)',
              borderRadius: '1rem',
              padding: previews.length ? '1rem' : '3rem',
              textAlign: 'center',
              background: 'var(--glass)',
              cursor: 'pointer',
              overflow: 'hidden',
              transition: 'border-color 0.2s'
            }}
            onClick={() => document.getElementById('fileInputScanner')?.click()}
          >
            {previews.length > 0 ? (
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                {previews.map((src, idx) => (
                  <div key={idx} style={{ position: 'relative' }}>
                    <img
                      src={src}
                      alt={`Preview ${idx + 1}`}
                      style={{ height: '160px', borderRadius: '0.5rem', objectFit: 'cover', border: '1px solid var(--border)' }}
                    />
                    <button
                      onClick={(ev) => { ev.stopPropagation(); removeFile(idx) }}
                      style={{
                        position: 'absolute', top: '4px', right: '4px',
                        background: 'rgba(0,0,0,0.6)', border: 'none',
                        borderRadius: '50%', width: '22px', height: '22px',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white'
                      }}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <ImageIcon size={48} style={{ color: 'var(--muted)', marginBottom: '1rem' }} />
                <p style={{ margin: 0, fontWeight: 500 }}>Click para subir imágenes</p>
                <p style={{ margin: '0.25rem 0 0', color: 'var(--muted)', fontSize: '0.8rem' }}>Puedes seleccionar múltiples screenshots</p>
              </>
            )}
            <input
              id="fileInputScanner"
              type="file"
              hidden
              multiple
              accept="image/*"
              onChange={handleFileChange}
            />
          </div>

          {/* Error Banner */}
          {error && (
            <div style={{
              marginTop: '1rem', padding: '0.75rem 1rem', borderRadius: '0.5rem',
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              color: '#f87171', fontSize: '0.85rem'
            }}>
              ⚠ {error}
            </div>
          )}

          {/* Analyze Button */}
          {files.length > 0 && (
            <button
              onClick={handleUpload}
              disabled={scanning}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              {scanning ? <RefreshCw className="animate-spin-custom" size={18} /> : <Zap size={18} />}
              {scanning
                ? `Analizando ${files.length} imagen${files.length > 1 ? 'es' : ''} con Gemma 3...`
                : `Importar Portfolio (${files.length} imagen${files.length > 1 ? 'es' : ''})`}
            </button>
          )}
        </>
      )}

      {/* Result Panel */}
      {result && (
        <div style={{ padding: '1.5rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '1rem', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--secondary)', marginBottom: '0.25rem' }}>
            <CheckCircle size={20} />
            <h4 style={{ margin: 0 }}>Importación Completada</h4>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.8rem', marginBottom: '1rem' }}>
            Confianza: <strong>{(result.confidence * 100).toFixed(0)}%</strong> — {result.positions.length} posiciones detectadas
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {result.positions.map((pos: any, idx: number) => (
              <div key={idx} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '0.5rem 0.75rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.05)',
                fontSize: '0.875rem'
              }}>
                <span style={{ fontWeight: 600 }}>{pos.ticker}</span>
                <span style={{ color: 'var(--secondary)' }}>{pos.weight}%</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" style={{ flex: 1 }}>Confirmar & Backtesting</button>
            <button className="btn" style={{ flex: 1 }} onClick={reset}>Repetir Scan</button>
          </div>
        </div>
      )}
    </div>
  )
}
