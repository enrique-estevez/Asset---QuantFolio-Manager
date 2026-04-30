"use client"

import React, { useState } from 'react'
import { Plus, Trash2, Save, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react'

interface PortfolioItem {
  ticker: string
  weight: number
}

interface BacktestResult {
  total_return: number
  sharpe_ratio: number
  max_drawdown: number
  equity_curve: { date: string; value: number }[]
  failed_tickers: string[]
  portfolio_id?: string
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

export default function PortfolioBuilder() {
  const [name, setName] = useState('')
  const [items, setItems] = useState<PortfolioItem[]>([{ ticker: '', weight: 0 }])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<BacktestResult | null>(null)

  const totalWeight = items.reduce((a, b) => a + (b.weight || 0), 0)
  const weightOk = Math.abs(totalWeight - 100) < 0.01
  const canSubmit = name.trim() && items.every(i => i.ticker.trim()) && weightOk

  const addItem = () => setItems([...items, { ticker: '', weight: 0 }])
  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index))
  const updateItem = (index: number, field: keyof PortfolioItem, value: string | number) => {
    const next = [...items]
    next[index] = { ...next[index], [field]: value }
    setItems(next)
  }

  const handleSaveAndBacktest = async () => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      // 1. Save portfolio
      const saveRes = await fetch(`${API_URL}/api/v1/portfolios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), items, method: 'MANUAL' }),
      })
      if (!saveRes.ok) throw new Error(`Error guardando portfolio: ${saveRes.statusText}`)
      const { id: portfolio_id } = await saveRes.json()

      // 2. Run backtest on the saved portfolio
      const btRes = await fetch(`${API_URL}/api/v1/portfolios/${portfolio_id}/backtest`, {
        method: 'POST',
      })
      if (!btRes.ok) throw new Error(`Error en backtest: ${btRes.statusText}`)
      const btData = await btRes.json()
      setResult({ ...btData, portfolio_id })

    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  const fmt = (n: number, decimals = 2) => n.toFixed(decimals)
  const pct = (n: number) => `${n >= 0 ? '+' : ''}${fmt(n * 100)}%`

  return (
    <div style={{ maxWidth: '800px', margin: '2rem auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* Builder card */}
      <div className="card">
        <h3>Portfolio Builder</h3>
        <p style={{ color: 'var(--muted)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
          Constructor manual de carteras. Los pesos deben sumar 100%.
        </p>

        {/* Portfolio name */}
        <input
          type="text"
          placeholder="Nombre del portfolio (ej. Growth 2025)"
          value={name}
          onChange={e => setName(e.target.value)}
          style={{
            width: '100%', padding: '0.75rem', marginBottom: '1rem',
            background: 'var(--background)', border: '1px solid var(--border)',
            borderRadius: '0.5rem', color: 'white',
          }}
        />

        {/* Asset rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {items.map((item, index) => (
            <div key={index} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Ticker (ej. NVDA)"
                value={item.ticker}
                onChange={e => updateItem(index, 'ticker', e.target.value.toUpperCase())}
                style={{
                  flex: 2, padding: '0.75rem',
                  background: 'var(--background)', border: '1px solid var(--border)',
                  borderRadius: '0.5rem', color: 'white',
                }}
              />
              <input
                type="number"
                placeholder="Peso %"
                value={item.weight || ''}
                onChange={e => updateItem(index, 'weight', parseFloat(e.target.value) || 0)}
                style={{
                  flex: 1, padding: '0.75rem',
                  background: 'var(--background)', border: '1px solid var(--border)',
                  borderRadius: '0.5rem', color: 'white',
                }}
              />
              <button onClick={() => removeItem(index)} className="btn" style={{ padding: '0.75rem' }}>
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={addItem} className="btn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plus size={18} /> Añadir activo
          </button>
          <button
            onClick={handleSaveAndBacktest}
            disabled={!canSubmit || loading}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: (!canSubmit || loading) ? 0.5 : 1 }}
          >
            <Save size={18} />
            {loading ? 'Calculando...' : 'Guardar y ejecutar backtest'}
          </button>
        </div>

        {/* Weight counter */}
        <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: 'var(--glass)', borderRadius: '0.5rem' }}>
          <p style={{ fontSize: '0.875rem' }}>
            Peso total:{' '}
            <span style={{ color: weightOk ? 'var(--secondary)' : 'var(--accent)', fontWeight: 600 }}>
              {fmt(totalWeight)}%
            </span>
            {!weightOk && totalWeight > 0 && (
              <span style={{ color: 'var(--accent)', marginLeft: '0.5rem', fontSize: '0.75rem' }}>
                — debe ser exactamente 100%
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '0.5rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <AlertTriangle size={18} style={{ color: '#ef4444', flexShrink: 0 }} />
          <p style={{ fontSize: '0.875rem', color: '#ef4444' }}>{error}</p>
        </div>
      )}

      {/* Backtest results */}
      {result && (
        <div className="card">
          <h3 style={{ marginBottom: '1.5rem' }}>Resultados del Backtest (1 año)</h3>

          {result.failed_tickers?.length > 0 && (
            <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '0.5rem' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--accent)' }}>
                ⚠ Sin datos: {result.failed_tickers.join(', ')} — pesos renormalizados automáticamente.
              </p>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
            <MetricCard
              label="Retorno total"
              value={pct(result.total_return)}
              positive={result.total_return >= 0}
            />
            <MetricCard
              label="Sharpe ratio"
              value={fmt(result.sharpe_ratio)}
              positive={result.sharpe_ratio >= 1}
            />
            <MetricCard
              label="Max drawdown"
              value={pct(result.max_drawdown)}
              positive={false}
            />
          </div>

          {result.equity_curve?.length > 0 && (
            <MiniChart curve={result.equity_curve} />
          )}
        </div>
      )}
    </div>
  )
}

function MetricCard({ label, value, positive }: { label: string; value: string; positive: boolean }) {
  return (
    <div style={{ padding: '1rem', background: 'var(--glass)', borderRadius: '0.5rem', textAlign: 'center' }}>
      <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.25rem' }}>{label}</p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
        {positive
          ? <TrendingUp size={14} style={{ color: 'var(--secondary)' }} />
          : <TrendingDown size={14} style={{ color: '#ef4444' }} />
        }
        <p style={{ fontSize: '1.25rem', fontWeight: 700, color: positive ? 'var(--secondary)' : '#ef4444' }}>
          {value}
        </p>
      </div>
    </div>
  )
}

function MiniChart({ curve }: { curve: { date: string; value: number }[] }) {
  const values = curve.map(p => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const w = 100
  const h = 60
  const points = curve.map((p, i) => {
    const x = (i / (curve.length - 1)) * w
    const y = h - ((p.value - min) / range) * h
    return `${x},${y}`
  }).join(' ')
  const positive = values[values.length - 1] >= values[0]

  return (
    <div style={{ marginTop: '1.5rem' }}>
      <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>Equity curve</p>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: '80px' }}>
        <polyline
          points={points}
          fill="none"
          stroke={positive ? 'var(--secondary)' : '#ef4444'}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--muted)' }}>
        <span>{curve[0]?.date}</span>
        <span>{curve[curve.length - 1]?.date}</span>
      </div>
    </div>
  )
}
