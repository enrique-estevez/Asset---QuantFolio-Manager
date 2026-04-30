"use client"

import { useState, useEffect } from 'react'
import { RefreshCcw, AlertCircle, CheckCircle2, Zap, ChevronDown } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

interface Portfolio { id: string; name: string }

interface Position {
  ticker: string
  target_weight: number
  current_weight: number
  drift: number
  price_current: number
  current_value: number
  growth_pct: number
}

interface Order { ticker: string; action: 'BUY' | 'SELL'; amount_pct: number; amount_usd: number }

interface DriftResult {
  positions: Position[]
  rebalancing_orders: Order[]
  total_drift: number
  total_current_value: number
}

function fmt$(n: number) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}

export default function DynamicManagement() {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [totalValue, setTotalValue] = useState(100_000)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<DriftResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${API_URL}/api/v1/portfolios`)
      .then(r => r.json())
      .then((list: Portfolio[]) => {
        setPortfolios(list)
        if (list.length > 0) setSelectedId(list[0].id)
      })
      .catch(() => {})
  }, [])

  const handleRebalance = async () => {
    if (!selectedId) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch(
        `${API_URL}/api/v1/portfolios/${selectedId}/drift?total_value=${totalValue}&lookback_days=252`
      )
      if (!res.ok) throw new Error(await res.text())
      setResult(await res.json())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  const driftColor = (d: number) =>
    d > 3 ? '#ef4444' : d < -3 ? '#10b981' : '#9ca3af'

  const actionLabel = (d: number) =>
    d > 3 ? 'VENDER' : d < -3 ? 'COMPRAR' : 'MANTENER'

  const selectStyle = {
    padding: '0.6rem 2.5rem 0.6rem 0.75rem', background: 'var(--background)',
    border: '1px solid var(--border)', borderRadius: '0.5rem', color: 'white',
    fontSize: '0.875rem', appearance: 'none' as const, cursor: 'pointer', width: '100%',
  }

  return (
    <div className="card" style={{ maxWidth: '900px', margin: '2rem auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <RefreshCcw size={24} style={{ color: 'var(--primary)' }} />
          <div>
            <h3 style={{ margin: 0 }}>Gestión Dinámica & Rebalanceo</h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
              Calcula el drift real de tu cartera usando precios actuales y genera órdenes de rebalanceo.
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '1rem', alignItems: 'end', marginBottom: '2rem' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.4rem' }}>Portfolio</label>
          {portfolios.length > 0 ? (
            <div style={{ position: 'relative' }}>
              <select value={selectedId} onChange={e => { setSelectedId(e.target.value); setResult(null) }} style={selectStyle}>
                {portfolios.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <ChevronDown size={14} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--muted)' }} />
            </div>
          ) : (
            <p style={{ fontSize: '0.8rem', color: 'var(--muted)', paddingTop: '0.6rem' }}>Sin portfolios — crea uno primero.</p>
          )}
        </div>

        <div>
          <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.4rem' }}>Valor total ($)</label>
          <input
            type="number" min={1000} step={1000} value={totalValue}
            onChange={e => { setTotalValue(Number(e.target.value)); setResult(null) }}
            style={{ ...selectStyle, appearance: undefined }}
          />
        </div>

        <button
          className="btn btn-primary"
          onClick={handleRebalance}
          disabled={loading || !selectedId}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: loading || !selectedId ? 0.5 : 1, whiteSpace: 'nowrap' }}
        >
          <RefreshCcw size={14} style={loading ? { animation: 'spin 1s linear infinite' } : {}} />
          {loading ? 'Calculando...' : 'Analizar Drift'}
        </button>
      </div>

      {error && <p style={{ color: '#ef4444', fontSize: '0.875rem', marginBottom: '1rem' }}>{error}</p>}

      {/* Empty state */}
      {!result && !loading && (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--muted)' }}>
          <RefreshCcw size={40} style={{ opacity: 0.1, marginBottom: '1rem' }} />
          <p>Selecciona un portfolio, introduce el valor total actual y ejecuta el análisis de drift.</p>
        </div>
      )}

      {result && (
        <>
          {/* Summary alert */}
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: result.total_drift > 5 ? 'rgba(239,68,68,0.08)' : 'rgba(99,102,241,0.08)', border: `1px solid ${result.total_drift > 5 ? 'rgba(239,68,68,0.3)' : 'var(--border)'}`, borderRadius: '0.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <AlertCircle size={20} style={{ color: result.total_drift > 5 ? '#ef4444' : 'var(--primary)', flexShrink: 0 }} />
            <div>
              <p style={{ margin: 0, fontWeight: 600 }}>
                Drift total: <span style={{ color: result.total_drift > 5 ? '#ef4444' : 'var(--secondary)' }}>{result.total_drift}%</span>
                {' '}— Valor actual estimado: <span style={{ color: 'white' }}>{fmt$(result.total_current_value)}</span>
              </p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--muted)' }}>
                Basado en 1 año de evolución de precios desde los pesos objetivo.
                {result.total_drift > 5 ? ' Se recomienda rebalancear.' : ' El portfolio está bien alineado.'}
              </p>
            </div>
          </div>

          {/* Positions table */}
          <div style={{ overflowX: 'auto', marginBottom: '1.5rem' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Ticker', 'Precio', 'Crecimiento', 'Peso Objetivo', 'Peso Actual', 'Drift', 'Acción'].map(h => (
                    <th key={h} style={{ padding: '0.5rem 0.75rem', textAlign: 'left', color: 'var(--muted)', fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.positions.map((p, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>{p.ticker}</td>
                    <td style={{ padding: '0.75rem' }}>${p.price_current.toLocaleString()}</td>
                    <td style={{ padding: '0.75rem', color: p.growth_pct >= 0 ? 'var(--secondary)' : '#ef4444' }}>
                      {p.growth_pct >= 0 ? '+' : ''}{p.growth_pct}%
                    </td>
                    <td style={{ padding: '0.75rem' }}>{p.target_weight}%</td>
                    <td style={{ padding: '0.75rem' }}>{p.current_weight}%</td>
                    <td style={{ padding: '0.75rem', color: driftColor(p.drift), fontWeight: 600 }}>
                      {p.drift > 0 ? '+' : ''}{p.drift}%
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.25rem 0.5rem', borderRadius: '0.25rem', color: driftColor(p.drift), border: `1px solid ${driftColor(p.drift)}` }}>
                        {actionLabel(p.drift)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Rebalancing orders */}
          {result.rebalancing_orders.length > 0 && (
            <div>
              <h4 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Zap size={16} style={{ color: 'var(--accent)' }} /> Órdenes de Rebalanceo Propuestas
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {result.rebalancing_orders.map((o, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: 'var(--glass)', borderRadius: '0.5rem', border: `1px solid ${o.action === 'SELL' ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)'}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.75rem', padding: '0.25rem 0.6rem', borderRadius: '0.25rem', background: o.action === 'SELL' ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)', color: o.action === 'SELL' ? '#ef4444' : '#10b981' }}>
                        {o.action}
                      </span>
                      <span style={{ fontWeight: 700 }}>{o.ticker}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ margin: 0, fontWeight: 600 }}>{fmt$(o.amount_usd)}</p>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted)' }}>{o.amount_pct}% del portfolio</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--muted)', fontSize: '0.75rem' }}>
                      <CheckCircle2 size={14} style={{ color: 'var(--secondary)' }} /> READY
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.rebalancing_orders.length === 0 && (
            <div style={{ padding: '1rem', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <CheckCircle2 size={18} style={{ color: '#10b981' }} />
              <p style={{ margin: 0, fontSize: '0.875rem' }}>
                Cartera bien alineada — ningún activo supera el umbral de ±3% de drift.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
