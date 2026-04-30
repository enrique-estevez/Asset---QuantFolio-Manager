"use client"

import { useState } from 'react'
import { Cloud, Sun, Sunrise, Wind, Info, TrendingUp, TrendingDown, RefreshCw, Check } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

const lazyPortfolios = [
  {
    id: '6040', name: 'Clásico 60/40', icon: <Sun size={24} />,
    description: 'El estándar de la industria. 60% Acciones, 40% Bonos. Equilibrio clásico entre crecimiento y estabilidad.',
    allocation: [{ ticker: 'VTI', weight: 60 }, { ticker: 'BND', weight: 40 }],
  },
  {
    id: 'allweather', name: 'All Weather (Ray Dalio)', icon: <Cloud size={24} />,
    description: 'Diseñada para prosperar en cualquier entorno económico: crecimiento, recesión, inflación y deflación.',
    allocation: [
      { ticker: 'VTI', weight: 30 }, { ticker: 'TLT', weight: 40 },
      { ticker: 'IEI', weight: 15 }, { ticker: 'GLD', weight: 7.5 }, { ticker: 'GSG', weight: 7.5 },
    ],
  },
  {
    id: 'permanent', name: 'Cartera Permanente (H. Browne)', icon: <Sunrise size={24} />,
    description: 'Simplicidad extrema: 25% en cada clase principal. Diseñada para sobrevivir cualquier ciclo económico.',
    allocation: [
      { ticker: 'VTI', weight: 25 }, { ticker: 'TLT', weight: 25 },
      { ticker: 'GLD', weight: 25 }, { ticker: 'SHY', weight: 25 },
    ],
  },
  {
    id: 'golden', name: 'Golden Butterfly', icon: <Wind size={24} />,
    description: 'Variación de la Permanente con sesgo en valor de pequeña capitalización para mayor crecimiento.',
    allocation: [
      { ticker: 'VTI', weight: 20 }, { ticker: 'IJS', weight: 20 }, { ticker: 'TLT', weight: 20 },
      { ticker: 'SHY', weight: 20 }, { ticker: 'GLD', weight: 20 },
    ],
  },
]

interface BacktestResult {
  total_return: number
  sharpe_ratio: number
  max_drawdown: number
  portfolio_id?: string
}

export default function LazyPortfolios() {
  const [selectedId, setSelectedId] = useState(lazyPortfolios[1].id)
  const [loading, setLoading] = useState<'backtest' | 'mc' | null>(null)
  const [btResult, setBtResult] = useState<BacktestResult | null>(null)
  const [mcResult, setMcResult] = useState<{ success_prob: number; expected_cagr: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const selected = lazyPortfolios.find(p => p.id === selectedId)!

  const handleSelect = (id: string) => {
    setSelectedId(id)
    setBtResult(null)
    setMcResult(null)
    setError(null)
    setSaved(false)
  }

  const handleChoose = async () => {
    setLoading('backtest')
    setError(null)
    setBtResult(null)
    try {
      const saveRes = await fetch(`${API_URL}/api/v1/portfolios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: selected.name, items: selected.allocation, method: 'LAZY' }),
      })
      if (!saveRes.ok) throw new Error('Error al guardar el portfolio')
      const { id } = await saveRes.json()

      const btRes = await fetch(`${API_URL}/api/v1/portfolios/${id}/backtest`, { method: 'POST' })
      if (!btRes.ok) throw new Error('Error en el backtest')
      const bt = await btRes.json()
      setBtResult({ ...bt, portfolio_id: id })
      setSaved(true)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(null)
    }
  }

  const handleSimulate = async () => {
    setLoading('mc')
    setError(null)
    setMcResult(null)
    try {
      const res = await fetch(`${API_URL}/api/v1/montecarlo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: selected.allocation, initial_capital: 100000, horizon_years: 10, n_simulations: 1000, target_capital: 200000 }),
      })
      if (!res.ok) throw new Error('Error en simulación')
      const data = await res.json()
      setMcResult({ success_prob: data.stats.success_prob, expected_cagr: data.stats.expected_cagr })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(null)
    }
  }

  const pct = (n: number) => `${n >= 0 ? '+' : ''}${(n * 100).toFixed(2)}%`

  return (
    <div className="card" style={{ maxWidth: '900px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <h3 style={{ margin: 0 }}>Carteras "Lazy" (Predefinidas)</h3>
        <p style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>Carteras clásicas de bajo mantenimiento para inversión pasiva a largo plazo.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 1fr) 2fr', gap: '2rem' }}>
        {/* Selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {lazyPortfolios.map(p => (
            <button key={p.id} onClick={() => handleSelect(p.id)}
              className={`card ${selectedId === p.id ? 'premium-card' : ''}`}
              style={{ textAlign: 'left', padding: '1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '1rem', border: selectedId === p.id ? '1px solid var(--primary)' : '1px solid var(--border)' }}
            >
              <div style={{ color: selectedId === p.id ? 'var(--primary)' : 'var(--muted)' }}>{p.icon}</div>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{p.name}</span>
            </button>
          ))}
        </div>

        {/* Detail */}
        <div className="card" style={{ background: 'var(--glass)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h4 style={{ margin: 0 }}>{selected.name}</h4>
            <Info size={18} style={{ color: 'var(--muted)' }} />
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>{selected.description}</p>

          {/* Allocation bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {selected.allocation.map(a => (
              <div key={a.ticker} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '50px', fontWeight: 700, color: 'var(--primary)', fontSize: '0.875rem' }}>{a.ticker}</div>
                <div style={{ flex: 1, height: '8px', background: 'var(--background)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${a.weight}%`, height: '100%', background: 'var(--primary)', boxShadow: '0 0 10px var(--primary-glow)' }} />
                </div>
                <div style={{ width: '40px', textAlign: 'right', fontWeight: 600, fontSize: '0.875rem' }}>{a.weight}%</div>
              </div>
            ))}
          </div>

          {/* Error */}
          {error && <p style={{ fontSize: '0.8rem', color: '#ef4444', marginTop: '1rem' }}>{error}</p>}

          {/* Backtest result */}
          {btResult && (
            <div style={{ marginTop: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.75rem' }}>
              {[
                { label: 'Retorno (1a)', val: pct(btResult.total_return), pos: btResult.total_return >= 0 },
                { label: 'Sharpe', val: btResult.sharpe_ratio.toFixed(2), pos: btResult.sharpe_ratio >= 1 },
                { label: 'Max DD', val: pct(btResult.max_drawdown), pos: false },
              ].map((m, i) => (
                <div key={i} style={{ padding: '0.75rem', background: 'var(--background)', borderRadius: '0.5rem', textAlign: 'center' }}>
                  <p style={{ fontSize: '0.65rem', color: 'var(--muted)', margin: '0 0 0.25rem' }}>{m.label}</p>
                  <p style={{ fontSize: '1rem', fontWeight: 700, color: m.pos ? 'var(--secondary)' : '#ef4444', margin: 0 }}>
                    {m.val}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Monte Carlo result */}
          {mcResult && (
            <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(99,102,241,0.08)', borderRadius: '0.5rem', display: 'flex', gap: '2rem', justifyContent: 'center' }}>
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '0.65rem', color: 'var(--muted)', margin: '0 0 0.25rem' }}>Prob. doblar capital (10a)</p>
                <p style={{ fontWeight: 700, color: 'var(--primary)', margin: 0 }}>{mcResult.success_prob}%</p>
              </div>
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '0.65rem', color: 'var(--muted)', margin: '0 0 0.25rem' }}>CAGR esperado</p>
                <p style={{ fontWeight: 700, color: mcResult.expected_cagr >= 0 ? 'var(--secondary)' : '#ef4444', margin: 0 }}>
                  {mcResult.expected_cagr > 0 ? '+' : ''}{mcResult.expected_cagr}%
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ marginTop: 'auto', paddingTop: '1.5rem', display: 'flex', gap: '1rem' }}>
            <button className="btn btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              onClick={handleChoose} disabled={loading !== null}>
              {loading === 'backtest'
                ? <><RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> Guardando...</>
                : saved ? <><Check size={14} /> Guardado</> : <><TrendingUp size={14} /> Elegir y hacer backtest</>}
            </button>
            <button className="btn" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              onClick={handleSimulate} disabled={loading !== null}>
              {loading === 'mc'
                ? <><RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> Simulando...</>
                : <><TrendingDown size={14} /> Simular 10 años</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
