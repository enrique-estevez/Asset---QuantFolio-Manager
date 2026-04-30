"use client"

import React, { useState, useEffect } from 'react'
import { ShieldAlert, BarChart3, Binary, Activity, Info, AlertTriangle, ChevronDown } from 'lucide-react'
import dynamic from 'next/dynamic'

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false })

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

interface Portfolio {
  id: string
  name: string
  portfolio_items: { ticker: string; weight: number }[]
}

interface RiskData {
  var: number
  expectedShortfall: number
  correlationMatrix: number[][]
  tickers: string[]
  drawdownSeries: { name: string; data: number[] }[]
  historicalEvents: { name: string; impact: string; outcome: string }[]
  mu_annual: number
  sigma_annual: number
  failed_tickers: string[]
}

export default function RiskAnalytics() {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<RiskData | null>(null)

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

  const handleRunAnalysis = async () => {
    if (!items.length) return
    setLoading(true)
    setError(null)
    setData(null)
    try {
      const res = await fetch(`${API_URL}/api/v1/risk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, initial_capital: 100000 }),
      })
      if (!res.ok) throw new Error(await res.text())
      setData(await res.json())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  const chartOptions: any = {
    chart: { type: 'area', toolbar: { show: false }, background: 'transparent' },
    stroke: { curve: 'straight', width: 2 },
    colors: ['#ef4444'],
    fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0 } },
    xaxis: { labels: { show: false }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: {
      labels: {
        style: { colors: '#71717a' },
        formatter: (v: number) => `${v.toFixed(1)}%`,
      },
    },
    tooltip: { theme: 'dark', y: { formatter: (v: number) => `${v.toFixed(2)}%` } },
    theme: { mode: 'dark' },
  }

  return (
    <div className="card" style={{ maxWidth: '1100px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <ShieldAlert size={24} style={{ color: 'var(--secondary)', flexShrink: 0 }} />
          <div>
            <h3 style={{ margin: 0 }}>Análisis de Riesgo & Estrés</h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
              VaR paramétrico, Expected Shortfall, correlaciones y stress tests históricos sobre precios reales.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {portfolios.length > 0 ? (
            <div style={{ position: 'relative' }}>
              <select
                value={selectedId}
                onChange={e => { setSelectedId(e.target.value); setData(null) }}
                style={{
                  padding: '0.6rem 2.5rem 0.6rem 0.75rem',
                  background: 'var(--background)', border: '1px solid var(--border)',
                  borderRadius: '0.5rem', color: 'white', fontSize: '0.875rem',
                  appearance: 'none', cursor: 'pointer', minWidth: '200px',
                }}
              >
                {portfolios.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <ChevronDown size={14} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--muted)' }} />
            </div>
          ) : (
            <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Sin portfolios — crea uno en Portfolio Builder.</p>
          )}

          {portfolios.length > 0 && (
            <button
              className="btn btn-primary"
              onClick={handleRunAnalysis}
              disabled={loading || !items.length}
              style={{ opacity: loading || !items.length ? 0.5 : 1 }}
            >
              {loading ? 'Calculando...' : 'Ejecutar Análisis'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '0.5rem', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem' }}>
          <AlertTriangle size={16} style={{ color: '#ef4444', flexShrink: 0, marginTop: '2px' }} />
          <p style={{ fontSize: '0.875rem', color: '#ef4444', margin: 0 }}>{error}</p>
        </div>
      )}

      {!data && !loading && !error && (
        <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--muted)' }}>
          <Binary size={48} style={{ opacity: 0.1, marginBottom: '1rem' }} />
          <p>Selecciona un portfolio y ejecuta el análisis para visualizar correlaciones y Value-at-Risk.</p>
        </div>
      )}

      {loading && (
        <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--muted)' }}>
          <BarChart3 size={32} style={{ opacity: 0.3, marginBottom: '1rem', animation: 'pulse 1.5s infinite' }} />
          <p>Descargando 5 años de precios y calculando matriz de riesgo...</p>
        </div>
      )}

      {data && (
        <>
          {data.failed_tickers?.length > 0 && (
            <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '0.5rem' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--accent)', margin: 0 }}>
                ⚠ Sin datos históricos suficientes: {data.failed_tickers.join(', ')}
              </p>
            </div>
          )}

          {/* Stats strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
            {[
              { label: 'Volatilidad Anual', val: `${data.sigma_annual}%`, color: 'var(--primary)' },
              { label: 'Drift Anual (μ)', val: `${data.mu_annual > 0 ? '+' : ''}${data.mu_annual}%`, color: data.mu_annual >= 0 ? 'var(--secondary)' : '#ef4444' },
              { label: 'VaR 95% (1 día)', val: `${data.var}%`, color: 'var(--accent)' },
              { label: 'CVaR / ES 95%', val: `${data.expectedShortfall}%`, color: '#ef4444' },
            ].map((m, i) => (
              <div key={i} style={{ padding: '1rem', background: 'var(--glass)', borderRadius: '0.5rem', textAlign: 'center' }}>
                <p style={{ fontSize: '0.7rem', color: 'var(--muted)', marginBottom: '0.25rem', textTransform: 'uppercase' }}>{m.label}</p>
                <p style={{ fontSize: '1.1rem', fontWeight: 700, color: m.color, margin: 0 }}>{m.val}</p>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

              {/* Drawdown chart */}
              <div className="card">
                <h4 style={{ marginBottom: '1rem' }}>Curva de Drawdown Histórico</h4>
                <div style={{ height: '250px' }}>
                  <Chart options={chartOptions} series={data.drawdownSeries} type="area" height="100%" />
                </div>
              </div>

              {/* Correlation matrix */}
              <div className="card">
                <h4 style={{ marginBottom: '1.5rem' }}>Matriz de Correlación</h4>
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${data.tickers.length + 1}, 1fr)`, gap: '4px' }}>
                  <div />
                  {data.tickers.map(t => (
                    <div key={t} style={{ textAlign: 'center', fontSize: '0.7rem', fontWeight: 700, padding: '4px 0' }}>{t}</div>
                  ))}
                  {data.tickers.map((t1, i) => (
                    <React.Fragment key={t1}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center' }}>{t1}</div>
                      {data.correlationMatrix[i].map((val, j) => (
                        <div key={j} style={{
                          aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.7rem', borderRadius: '4px',
                          background: val >= 0
                            ? `rgba(99, 102, 241, ${Math.abs(val) * 0.9})`
                            : `rgba(239, 68, 68, ${Math.abs(val) * 0.9})`,
                          color: Math.abs(val) > 0.5 ? 'white' : 'var(--muted)',
                        }}>
                          {val.toFixed(2)}
                        </div>
                      ))}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* VaR card */}
              <div className="card premium-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <p className="stat-label">Value-at-Risk (95 %)</p>
                  <Info size={16} style={{ color: 'var(--muted)' }} />
                </div>
                <p className="stat-value" style={{ color: 'var(--accent)' }}>{data.var}%</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.5rem' }}>
                  Hay un 5% de probabilidad de perder más de <strong>{data.var}%</strong> en una sola sesión.
                </p>
                <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                  En el peor escenario (CVaR): <strong style={{ color: '#ef4444' }}>{data.expectedShortfall}%</strong>
                </p>
              </div>

              {/* Stress tests */}
              <div className="card">
                <h4 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Activity size={18} /> Impacto de Eventos Históricos
                </h4>
                {data.historicalEvents.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {data.historicalEvents.map((e, i) => (
                      <div key={i} style={{ fontSize: '0.8125rem', padding: '0.75rem', background: 'var(--glass)', borderRadius: '0.5rem' }}>
                        <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{e.name}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span style={{ color: parseFloat(e.impact) < 0 ? '#ef4444' : 'var(--secondary)' }}>
                            Retorno: {e.impact}
                          </span>
                          <span style={{ color: 'var(--muted)', fontSize: '0.75rem' }}>{e.outcome}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    No hay datos históricos suficientes para estos eventos en el portfolio seleccionado.
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
