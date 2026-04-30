"use client"

import { useState, useEffect } from 'react'
import { Binary, AlertCircle, RefreshCw, BarChart, ChevronDown } from 'lucide-react'
import dynamic from 'next/dynamic'

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false })

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

interface Portfolio {
  id: string
  name: string
  portfolio_items: { ticker: string; weight: number }[]
}

interface MCStats {
  success_prob: number
  expected_cagr: number
  loss_20pct_prob: number
  median_final: number
}

interface MCData {
  percentiles: { p10: number[]; p50: number[]; p90: number[] }
  stats: MCStats
  horizon_years: number
  n_simulations: number
  mu_annual: number
  sigma_annual: number
  failed_tickers: string[]
}

function fmt$(n: number) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}

export default function MonteCarloSimulation() {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [horizonYears, setHorizonYears] = useState<number>(5)
  const [initialCapital, setInitialCapital] = useState<number>(100_000)
  const [targetCapital, setTargetCapital] = useState<number>(150_000)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<MCData | null>(null)

  useEffect(() => {
    fetch(`${API_URL}/api/v1/portfolios`)
      .then(r => r.json())
      .then((list: Portfolio[]) => {
        setPortfolios(list)
        if (list.length > 0) setSelectedId(list[0].id)
      })
      .catch(() => {})
  }, [])

  const selectedPortfolio = portfolios.find(p => p.id === selectedId)
  const items = selectedPortfolio?.portfolio_items ?? []

  const handleSimulate = async () => {
    if (!items.length) return
    setLoading(true)
    setError(null)
    setData(null)
    try {
      const res = await fetch(`${API_URL}/api/v1/montecarlo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items,
          initial_capital: initialCapital,
          horizon_years: horizonYears,
          n_simulations: 1000,
          target_capital: targetCapital,
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      setData(await res.json())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  const chartSeries = data
    ? [
        { name: 'Percentil 90 (Optimista)',  data: data.percentiles.p90 },
        { name: 'Percentil 50 (Mediana)',     data: data.percentiles.p50 },
        { name: 'Percentil 10 (Pesimista)',   data: data.percentiles.p10 },
      ]
    : []

  const nPoints = data?.percentiles.p50.length ?? 1
  const chartOptions: any = {
    chart: { type: 'line', toolbar: { show: false }, background: 'transparent', animations: { enabled: false } },
    stroke: { curve: 'smooth', width: [2, 3, 2], dashArray: [6, 0, 6] },
    colors: ['#10b981', '#6366f1', '#ef4444'],
    xaxis: {
      categories: Array.from({ length: nPoints }, (_, i) => {
        const month = Math.round((i / (nPoints - 1)) * horizonYears * 12)
        return month % 12 === 0 ? `Año ${month / 12}` : ''
      }),
      labels: { style: { colors: '#71717a', fontSize: '10px' } },
      tickAmount: horizonYears,
    },
    yaxis: {
      labels: {
        style: { colors: '#71717a' },
        formatter: (v: number) => fmt$(v),
      },
    },
    grid: { borderColor: 'var(--border)', strokeDashArray: 4 },
    legend: { show: true, labels: { colors: 'white' } },
    tooltip: { theme: 'dark', y: { formatter: (v: number) => fmt$(v) } },
    theme: { mode: 'dark' },
  }

  const selectStyle = {
    padding: '0.6rem 2.5rem 0.6rem 0.75rem',
    background: 'var(--background)', border: '1px solid var(--border)',
    borderRadius: '0.5rem', color: 'white', fontSize: '0.875rem',
    appearance: 'none' as const, cursor: 'pointer',
  }

  const inputStyle = {
    padding: '0.6rem 0.75rem',
    background: 'var(--background)', border: '1px solid var(--border)',
    borderRadius: '0.5rem', color: 'white', fontSize: '0.875rem', width: '100%',
  }

  return (
    <div className="card" style={{ maxWidth: '1000px', margin: '2rem auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Binary size={24} style={{ color: 'var(--primary)', flexShrink: 0 }} />
          <div>
            <h3 style={{ margin: 0 }}>Simulación Monte Carlo (1.000 iteraciones)</h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
              GBM con media y volatilidad históricas reales. Percentiles 10/50/90 a lo largo del horizonte.
            </p>
          </div>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleSimulate}
          disabled={loading || !items.length}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: loading || !items.length ? 0.5 : 1 }}
        >
          {loading ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <RefreshCw size={16} />}
          {loading ? 'Simulando...' : 'Simular Proyecciones'}
        </button>
      </div>

      {/* Controls */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {/* Portfolio selector */}
        <div style={{ gridColumn: 'span 2' }}>
          <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.4rem' }}>Portfolio</label>
          {portfolios.length > 0 ? (
            <div style={{ position: 'relative' }}>
              <select
                value={selectedId}
                onChange={e => { setSelectedId(e.target.value); setData(null) }}
                style={{ ...selectStyle, width: '100%' }}
              >
                {portfolios.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <ChevronDown size={14} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--muted)' }} />
            </div>
          ) : (
            <p style={{ fontSize: '0.8rem', color: 'var(--muted)', paddingTop: '0.6rem' }}>Sin portfolios. Crea uno en Portfolio Builder.</p>
          )}
        </div>

        {/* Horizon */}
        <div>
          <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.4rem' }}>Horizonte (años)</label>
          <input
            type="number" min={1} max={30} value={horizonYears}
            onChange={e => { setHorizonYears(Number(e.target.value)); setData(null) }}
            style={inputStyle}
          />
        </div>

        {/* Initial capital */}
        <div>
          <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.4rem' }}>Capital inicial ($)</label>
          <input
            type="number" min={1000} step={1000} value={initialCapital}
            onChange={e => { setInitialCapital(Number(e.target.value)); setData(null) }}
            style={inputStyle}
          />
        </div>

        {/* Target capital */}
        <div style={{ gridColumn: 'span 2' }}>
          <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.4rem' }}>Capital objetivo ($) — para calcular prob. de éxito</label>
          <input
            type="number" min={1000} step={1000} value={targetCapital}
            onChange={e => { setTargetCapital(Number(e.target.value)); setData(null) }}
            style={inputStyle}
          />
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
          <p style={{ fontSize: '0.875rem', color: '#ef4444', margin: 0 }}>{error}</p>
        </div>
      )}

      {/* Empty state */}
      {!data && !loading && !error && (
        <div style={{ height: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
          <BarChart size={48} style={{ opacity: 0.1, marginBottom: '1rem' }} />
          <p>Proyecta la probabilidad de éxito de tu cartera en múltiples escenarios.</p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div style={{ height: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <RefreshCw size={32} style={{ color: 'var(--primary)', animation: 'spin 1s linear infinite' }} />
          <p style={{ marginTop: '1rem', color: 'var(--muted)' }}>Ejecutando 1.000 caminos GBM...</p>
        </div>
      )}

      {/* Results */}
      {data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {data.failed_tickers?.length > 0 && (
            <div style={{ padding: '0.75rem', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '0.5rem' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--accent)', margin: 0 }}>
                ⚠ Sin datos: {data.failed_tickers.join(', ')} — pesos renormalizados.
              </p>
            </div>
          )}

          {/* Params strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
            <div style={{ padding: '0.75rem', background: 'var(--glass)', borderRadius: '0.5rem', fontSize: '0.8rem' }}>
              <span style={{ color: 'var(--muted)' }}>Drift anual (μ): </span>
              <strong style={{ color: data.mu_annual >= 0 ? 'var(--secondary)' : '#ef4444' }}>
                {data.mu_annual > 0 ? '+' : ''}{data.mu_annual}%
              </strong>
            </div>
            <div style={{ padding: '0.75rem', background: 'var(--glass)', borderRadius: '0.5rem', fontSize: '0.8rem' }}>
              <span style={{ color: 'var(--muted)' }}>Volatilidad anual (σ): </span>
              <strong style={{ color: 'var(--primary)' }}>{data.sigma_annual}%</strong>
            </div>
          </div>

          {/* Chart */}
          <div className="card" style={{ height: '400px' }}>
            <Chart options={chartOptions} series={chartSeries} type="line" height="100%" />
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
            <div className="card premium-card">
              <p className="stat-label">Prob. alcanzar {fmt$(targetCapital)}</p>
              <p className="stat-value" style={{ color: data.stats.success_prob >= 50 ? 'var(--secondary)' : 'var(--accent)' }}>
                {data.stats.success_prob}%
              </p>
            </div>
            <div className="card">
              <p className="stat-label">CAGR esperado (mediana)</p>
              <p className="stat-value" style={{ color: data.stats.expected_cagr >= 0 ? 'var(--secondary)' : '#ef4444' }}>
                {data.stats.expected_cagr > 0 ? '+' : ''}{data.stats.expected_cagr}%
              </p>
            </div>
            <div className="card">
              <p className="stat-label">Valor mediana final</p>
              <p className="stat-value">{fmt$(data.stats.median_final)}</p>
            </div>
            <div className="card">
              <p className="stat-label">Prob. pérdida &gt; 20%</p>
              <p className="stat-value" style={{ color: 'var(--accent)' }}>
                {data.stats.loss_20pct_prob}%
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', padding: '1rem', background: 'rgba(99, 102, 241, 0.05)', borderRadius: '1rem', border: '1px solid var(--border)' }}>
            <AlertCircle size={18} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '1px' }} />
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', margin: 0 }}>
              Simulación basada en Movimiento Browniano Geométrico con μ={data.mu_annual}% y σ={data.sigma_annual}% anualizados
              a partir de {Math.round(data.n_simulations)} trayectorias × {data.horizon_years} años.
              Los resultados son probabilísticos y no garantizan rentabilidades futuras.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
