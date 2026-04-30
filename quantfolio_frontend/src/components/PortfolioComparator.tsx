"use client"

import { useState, useEffect } from 'react'
import { Split, Trophy, AlertCircle, ArrowLeftRight, Zap, ChevronDown, RefreshCw } from 'lucide-react'
import dynamic from 'next/dynamic'

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false })

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

interface Portfolio { id: string; name: string }

interface CompareResult {
  portfolio_a: { name: string; total_return: number; sharpe_ratio: number; max_drawdown: number; equity_curve: { date: string; value: number }[] }
  portfolio_b: { name: string; total_return: number; sharpe_ratio: number; max_drawdown: number; equity_curve: { date: string; value: number }[] }
  winner: 'a' | 'b'
  winner_reason: string
  swap_suggestion: { out: string; in: string; reason: string } | null
}

export default function PortfolioComparator() {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [idA, setIdA] = useState('')
  const [idB, setIdB] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<CompareResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${API_URL}/api/v1/portfolios`)
      .then(r => r.json())
      .then((list: Portfolio[]) => {
        setPortfolios(list)
        if (list.length >= 1) setIdA(list[0].id)
        if (list.length >= 2) setIdB(list[1].id)
      })
      .catch(() => {})
  }, [])

  const canCompare = idA && idB && idA !== idB

  const handleCompare = async () => {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch(`${API_URL}/api/v1/compare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ portfolio_id_a: idA, portfolio_id_b: idB }),
      })
      if (!res.ok) throw new Error(await res.text())
      setResult(await res.json())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  const selectStyle = {
    padding: '0.6rem 2.5rem 0.6rem 0.75rem', background: 'var(--background)',
    border: '1px solid var(--border)', borderRadius: '0.5rem', color: 'white',
    fontSize: '0.875rem', appearance: 'none' as const, cursor: 'pointer', minWidth: '180px',
  }

  const chartSeries = result ? [
    { name: result.portfolio_a.name, data: result.portfolio_a.equity_curve.map(p => ({ x: new Date(p.date).getTime(), y: p.value })) },
    { name: result.portfolio_b.name, data: result.portfolio_b.equity_curve.map(p => ({ x: new Date(p.date).getTime(), y: p.value })) },
  ] : []

  const chartOptions: any = {
    chart: { type: 'line', toolbar: { show: false }, background: 'transparent', animations: { enabled: false } },
    stroke: { curve: 'smooth', width: 3 },
    colors: ['#71717a', '#6366f1'],
    xaxis: { type: 'datetime', labels: { show: false }, axisBorder: { show: false } },
    yaxis: { labels: { style: { colors: '#71717a' }, formatter: (v: number) => `$${(v / 1000).toFixed(0)}k` } },
    grid: { borderColor: 'var(--border)', strokeDashArray: 4 },
    legend: { show: true, labels: { colors: 'white' } },
    tooltip: { theme: 'dark', x: { format: 'dd MMM yyyy' }, y: { formatter: (v: number) => `$${v.toLocaleString()}` } },
    theme: { mode: 'dark' },
  }

  const pct = (n: number) => `${n >= 0 ? '+' : ''}${(n * 100).toFixed(2)}%`
  const winner = result ? (result.winner === 'a' ? result.portfolio_a : result.portfolio_b) : null
  const loser  = result ? (result.winner === 'a' ? result.portfolio_b : result.portfolio_a) : null

  return (
    <div className="card" style={{ maxWidth: '1000px', margin: '2rem auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Split size={24} style={{ color: 'var(--primary)' }} />
          <div>
            <h3 style={{ margin: 0 }}>Comparador & Optimizador</h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
              Compara dos portfolios guardados con backtests reales sobre datos históricos.
            </p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleCompare} disabled={loading || !canCompare}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: (!canCompare || loading) ? 0.5 : 1 }}>
          {loading ? <><RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> Calculando...</> : 'Comparar'}
        </button>
      </div>

      {/* Selectors */}
      {portfolios.length < 2 ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted)', background: 'var(--glass)', borderRadius: '0.5rem' }}>
          <Split size={32} style={{ opacity: 0.2, marginBottom: '0.75rem' }} />
          <p>Necesitas al menos 2 portfolios guardados. Créalos en Portfolio Builder o elige una Lazy Portfolio.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
          {[{ label: 'Cartera A', id: idA, set: setIdA }, { label: 'Cartera B', id: idB, set: setIdB }].map(({ label, id, set }) => (
            <div key={label}>
              <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.4rem' }}>{label}</p>
              <div style={{ position: 'relative' }}>
                <select value={id} onChange={e => { set(e.target.value); setResult(null) }} style={{ ...selectStyle, width: '100%' }}>
                  {portfolios.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <ChevronDown size={14} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--muted)' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p style={{ color: '#ef4444', fontSize: '0.875rem', marginBottom: '1rem' }}>{error}</p>}

      {/* Results */}
      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Winner banner */}
          <div className="card premium-card" style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <div style={{ background: 'var(--secondary)', padding: '0.875rem', borderRadius: '50%', color: 'white', flexShrink: 0 }}>
              <Trophy size={28} />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '1.1rem' }}>Ganador: {winner?.name}</h4>
              <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginTop: '0.25rem', lineHeight: 1.5 }}>{result.winner_reason}</p>
            </div>
          </div>

          {/* Equity curve */}
          <div className="card" style={{ height: '300px' }}>
            <Chart options={chartOptions} series={chartSeries} type="line" height="100%" />
          </div>

          {/* Metrics grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            {[winner, loser].map((p, i) => p && (
              <div key={i} className="card" style={{ border: i === 0 ? '1px solid var(--secondary)' : '1px solid var(--border)' }}>
                <p className="stat-label" style={{ color: i === 0 ? 'var(--secondary)' : 'var(--muted)', marginBottom: '1rem' }}>
                  {i === 0 ? '🏆 ' : ''}{p.name}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  {[
                    { label: 'Retorno', val: pct(p.total_return), pos: p.total_return >= 0 },
                    { label: 'Sharpe', val: p.sharpe_ratio.toFixed(2), pos: p.sharpe_ratio >= 1 },
                    { label: 'Max DD', val: pct(p.max_drawdown), pos: false },
                  ].map((m, j) => (
                    <div key={j}>
                      <span style={{ fontSize: '1.1rem', fontWeight: 700, color: m.pos ? 'var(--secondary)' : '#ef4444' }}>{m.val}</span>
                      <p style={{ fontSize: '0.7rem', color: 'var(--muted)', margin: 0 }}>{m.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Swap suggestion */}
          {result.swap_suggestion && (
            <div className="card" style={{ border: '1px solid var(--accent)', background: 'rgba(245,158,11,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: 'var(--accent)' }}>
                <Zap size={18} />
                <h4 style={{ margin: 0 }}>Sugerencia de Intercambio</h4>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexWrap: 'wrap' }}>
                <div style={{ textAlign: 'center' }}>
                  <span style={{ fontWeight: 700, color: 'var(--muted)', textDecoration: 'line-through' }}>{result.swap_suggestion.out}</span>
                  <p style={{ fontSize: '0.75rem', margin: 0 }}>Vender</p>
                </div>
                <ArrowLeftRight size={20} style={{ color: 'var(--muted)' }} />
                <div style={{ textAlign: 'center' }}>
                  <span style={{ fontWeight: 700, color: 'var(--secondary)' }}>{result.swap_suggestion.in}</span>
                  <p style={{ fontSize: '0.75rem', margin: 0 }}>Comprar</p>
                </div>
                <div style={{ flex: 1, fontSize: '0.8rem', color: 'var(--muted)', borderLeft: '1px solid var(--border)', paddingLeft: '1.5rem', minWidth: '200px' }}>
                  {result.swap_suggestion.reason}
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', padding: '0.75rem 1rem', background: 'rgba(99,102,241,0.05)', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
            <AlertCircle size={16} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
            <p style={{ fontSize: '0.8rem', color: 'var(--muted)', margin: 0 }}>
              Comparación basada en backtest de 252 días (1 año) con datos reales. El rendimiento pasado no garantiza resultados futuros.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
