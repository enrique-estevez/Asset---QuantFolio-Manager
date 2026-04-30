"use client"

import { useState } from 'react'
import { Briefcase, BarChart, Users, TrendingUp, Shield, RefreshCw, Check, ChevronDown } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

const SECTORS = ["Tecnología", "Salud", "Finanzas", "Consumo", "Energía", "Industrial", "Real Estate"]

const WEIGHTING_SCHEMES = [
  { id: 'equal',       label: 'Equiponderada',            icon: <Users size={15} /> },
  { id: 'market_cap',  label: 'Capitalización de Mercado', icon: <BarChart size={15} /> },
  { id: 'hist_return', label: 'Retorno Histórico (1a)',    icon: <TrendingUp size={15} /> },
  { id: 'inv_vol',     label: 'Inversa a la Volatilidad',  icon: <Shield size={15} /> },
]

interface Asset {
  ticker: string
  weight: number
  current_price: number | null
  institutional_pct: number
}

interface ReplicateResult {
  assets: Asset[]
  etf_source: string
  sector: string
  weighting: string
  summary: string
}

function fmt$(n: number) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
}

export default function ReplicativePortfolios() {
  const [sector, setSector]     = useState('Tecnología')
  const [nAssets, setNAssets]   = useState(10)
  const [weighting, setWeighting] = useState('market_cap')
  const [loading, setLoading]   = useState(false)
  const [saving, setSaving]     = useState(false)
  const [saved, setSaved]       = useState(false)
  const [result, setResult]     = useState<ReplicateResult | null>(null)
  const [error, setError]       = useState<string | null>(null)

  const handleScan = async () => {
    setLoading(true)
    setError(null)
    setResult(null)
    setSaved(false)
    try {
      const res = await fetch(`${API_URL}/api/v1/replicate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sector, n_assets: nAssets, weighting }),
      })
      if (!res.ok) throw new Error(await res.text())
      setResult(await res.json())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!result) return
    setSaving(true)
    setError(null)
    try {
      const items = result.assets.map(a => ({ ticker: a.ticker, weight: a.weight }))
      const total = items.reduce((s, i) => s + i.weight, 0)
      if (total !== 100 && items.length > 0) {
        const diff = 100 - total
        items[0].weight = Math.round((items[0].weight + diff) * 100) / 100
      }
      const res = await fetch(`${API_URL}/api/v1/portfolios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `Replicativa ${result.etf_source} — ${result.sector}`, items, method: 'REPLICATIVE' }),
      })
      if (!res.ok) throw new Error(await res.text())
      setSaved(true)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  const selectStyle = {
    width: '100%', padding: '0.75rem 2.5rem 0.75rem 0.75rem',
    background: 'var(--background)', border: '1px solid var(--border)',
    borderRadius: '0.5rem', color: 'white', fontSize: '0.875rem',
    appearance: 'none' as const, cursor: 'pointer',
  }

  return (
    <div className="card" style={{ maxWidth: '900px', margin: '2rem auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ background: 'var(--primary-glow)', padding: '0.75rem', borderRadius: '0.75rem', color: 'var(--primary)' }}>
          <Briefcase size={24} />
        </div>
        <div>
          <h3 style={{ margin: 0 }}>Carteras Replicativas</h3>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.875rem' }}>
            Replica los holdings reales de los grandes ETFs sectoriales con tu criterio de ponderación.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '2rem' }}>
        {/* Config panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          <div>
            <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.4rem' }}>Sector Objetivo</label>
            <div style={{ position: 'relative' }}>
              <select value={sector} onChange={e => { setSector(e.target.value); setResult(null); setSaved(false) }} style={selectStyle}>
                {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <ChevronDown size={14} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--muted)' }} />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.4rem' }}>
              Número de Activos — <strong style={{ color: 'white' }}>{nAssets}</strong>
            </label>
            <input
              type="range" min={5} max={20} step={1} value={nAssets}
              onChange={e => { setNAssets(Number(e.target.value)); setResult(null); setSaved(false) }}
              style={{ width: '100%', accentColor: 'var(--primary)' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--muted)' }}>
              <span>5</span><span>20</span>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.5rem' }}>Criterio de Ponderación</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {WEIGHTING_SCHEMES.map(s => (
                <button key={s.id} onClick={() => { setWeighting(s.id); setResult(null); setSaved(false) }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '0.65rem 0.9rem',
                    borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8125rem', fontWeight: 500,
                    background: weighting === s.id ? 'rgba(99,102,241,0.15)' : 'var(--glass)',
                    border: `1px solid ${weighting === s.id ? 'var(--primary)' : 'var(--border)'}`,
                    color: weighting === s.id ? 'var(--primary)' : 'var(--muted)',
                  }}
                >
                  {s.icon} {s.label}
                </button>
              ))}
            </div>
          </div>

          <button className="btn btn-primary" onClick={handleScan} disabled={loading}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.9rem', marginTop: 'auto' }}>
            {loading
              ? <><RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> Escaneando...</>
              : 'Escanear ETF Institucional'}
          </button>
        </div>

        {/* Results panel */}
        <div className="card" style={{ background: 'var(--glass)', display: 'flex', flexDirection: 'column', minHeight: '400px' }}>
          {!result && !loading && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', textAlign: 'center', padding: '2rem' }}>
              <Briefcase size={40} style={{ opacity: 0.15, marginBottom: '1rem' }} />
              <p style={{ fontSize: '0.875rem' }}>Configura el sector y el criterio de ponderación, luego ejecuta el escaneo.</p>
            </div>
          )}

          {loading && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
              <RefreshCw size={28} style={{ color: 'var(--primary)', animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
              <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>Obteniendo holdings del ETF y precios en tiempo real...</p>
            </div>
          )}

          {error && <p style={{ color: '#ef4444', fontSize: '0.8rem', padding: '1rem' }}>{error}</p>}

          {result && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
              {/* Summary */}
              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                    ETF Fuente: <span style={{ color: 'var(--primary)' }}>{result.etf_source}</span>
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>{result.assets.length} activos</span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--muted)', margin: 0 }}>{result.summary}</p>
              </div>

              {/* Assets table */}
              <div style={{ overflowX: 'auto', flex: 1 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      {['Ticker', 'Peso', 'Precio', 'ETF %'].map(h => (
                        <th key={h} style={{ padding: '0.4rem 0.6rem', textAlign: 'left', color: 'var(--muted)', fontSize: '0.65rem', textTransform: 'uppercase', fontWeight: 600 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.assets.map((a, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.55rem 0.6rem', fontWeight: 700, color: 'var(--primary)' }}>{a.ticker}</td>
                        <td style={{ padding: '0.55rem 0.6rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ width: '50px', height: '5px', background: 'var(--background)', borderRadius: '3px', overflow: 'hidden' }}>
                              <div style={{ width: `${Math.min(a.weight, 100)}%`, height: '100%', background: 'var(--primary)', boxShadow: '0 0 6px var(--primary-glow)' }} />
                            </div>
                            <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>{a.weight}%</span>
                          </div>
                        </td>
                        <td style={{ padding: '0.55rem 0.6rem', color: 'var(--muted)' }}>
                          {a.current_price != null ? fmt$(a.current_price) : '—'}
                        </td>
                        <td style={{ padding: '0.55rem 0.6rem', color: 'var(--muted)', fontSize: '0.75rem' }}>
                          {a.institutional_pct > 0 ? `${a.institutional_pct}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Save */}
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || saved}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '1rem', opacity: saved ? 0.7 : 1 }}>
                {saving
                  ? <><RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} /> Guardando...</>
                  : saved
                    ? <><Check size={13} /> Cartera guardada</>
                    : 'Guardar Cartera'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
