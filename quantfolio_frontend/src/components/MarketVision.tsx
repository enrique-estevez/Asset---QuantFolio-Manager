"use client"

import { useState, useEffect } from 'react'
import { Globe, TrendingUp, TrendingDown, Minus, Search, RefreshCw } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

interface Sector {
  name: string
  etf: string
  change: number
  sentiment: number
  label: string
}

interface Indicator { label: string; value: string }

interface SentimentData {
  sectors: Sector[]
  indicators: Indicator[]
  score: number
  macro_summary: string
  top_trends: string[]
}

export default function MarketVision() {
  const [data, setData] = useState<SentimentData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchSentiment = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_URL}/api/v1/market/sentiment`)
      if (!res.ok) throw new Error(await res.text())
      setData(await res.json())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchSentiment() }, [])

  const sectorBg = (s: number) =>
    s > 0.5 ? 'rgba(16,185,129,0.1)' : s < 0 ? 'rgba(239,68,68,0.1)' : 'var(--glass)'
  const sectorBorder = (s: number) =>
    s > 0.5 ? 'var(--secondary)' : s < 0 ? '#ef4444' : 'var(--border)'
  const sectorColor = (s: number) =>
    s > 0 ? 'var(--secondary)' : s < 0 ? '#ef4444' : 'var(--muted)'

  return (
    <div className="card" style={{ maxWidth: '1100px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Globe size={24} className="text-primary" />
          <div>
            <h3 style={{ margin: 0 }}>Visión de Mercado Global & Sentimiento</h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
              Momentum sectorial real (1 mes) y métricas macro en vivo vía datos de mercado.
            </p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={fetchSentiment} disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <RefreshCw size={14} style={loading ? { animation: 'spin 1s linear infinite' } : {}} />
          {loading ? 'Analizando...' : 'Actualizar Análisis Macro'}
        </button>
      </div>

      {error && <p style={{ color: '#ef4444', fontSize: '0.875rem', marginBottom: '1rem' }}>{error}</p>}

      {loading && !data && (
        <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--muted)' }}>
          <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--primary)', marginBottom: '1rem' }} />
          <p>Obteniendo momentum sectorial y métricas macro...</p>
        </div>
      )}

      {data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {/* Sector heatmap */}
          <div className="card premium-card" style={{ gridColumn: 'span 2' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h4>Heatmap de Sentimiento Sectorial</h4>
              <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                Score global: <strong style={{ color: sectorColor(data.score) }}>{data.score > 0 ? '+' : ''}{data.score}</strong>
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '1rem', marginTop: '1.5rem' }}>
              {data.sectors.map(s => (
                <div key={s.name} style={{ padding: '1.25rem', borderRadius: '1rem', background: sectorBg(s.sentiment), border: `1px solid ${sectorBorder(s.sentiment)}`, textAlign: 'center' }}>
                  <p className="stat-label" style={{ color: 'white' }}>{s.name}</p>
                  <p style={{ fontSize: '0.65rem', color: 'var(--muted)', margin: '0.1rem 0' }}>{s.etf}</p>
                  <p style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0.5rem 0' }}>{s.change > 0 ? '+' : ''}{s.change}%</p>
                  <div style={{ fontSize: '0.72rem', color: sectorColor(s.sentiment), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    {s.sentiment > 0 ? <TrendingUp size={13} /> : s.sentiment < 0 ? <TrendingDown size={13} /> : <Minus size={13} />}
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Indicators + AI summary */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="card">
              <h4>Señales IA Globales</h4>
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {data.indicators.length === 0 && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Indicadores macro no disponibles.</p>
                )}
                {data.indicators.map(ind => (
                  <div key={ind.label} style={{ fontSize: '0.875rem', display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                    <span>{ind.label}</span>
                    <span style={{ fontWeight: 700 }}>{ind.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ background: 'var(--primary-glow)', borderColor: 'var(--primary)' }}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Search size={18} /> Resumen Estratégico IA</h4>
              <p style={{ fontSize: '0.8125rem', marginTop: '1rem', lineHeight: 1.6 }}>{data.macro_summary}</p>
              {data.top_trends.length > 0 && (
                <div style={{ marginTop: '1rem' }}>
                  <p className="stat-label" style={{ color: 'white', marginBottom: '0.5rem' }}>Tendencias Emergentes:</p>
                  {data.top_trends.map(t => (
                    <div key={t} style={{ fontSize: '0.75rem', background: 'var(--background)', padding: '0.4rem 0.6rem', borderRadius: '4px', marginBottom: '0.4rem', border: '1px solid var(--border)' }}>
                      • {t}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
