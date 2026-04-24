"use client"

import React, { useState } from 'react'
import { ShieldAlert, BarChart3, Binary, Activity, Info, AlertTriangle } from 'lucide-react'
import dynamic from 'next/dynamic'

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false })

export default function RiskAnalytics() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<any>(null)

  const handleRunAnalysis = async () => {
    setLoading(true)
    await new Promise(r => setTimeout(r, 2000))
    setData({
      var: 2.5,
      expectedShortfall: 3.8,
      correlationMatrix: [
        [1.0, 0.82, 0.45, -0.1],
        [0.82, 1.0, 0.50, -0.05],
        [0.45, 0.50, 1.0, 0.2],
        [-0.1, -0.05, 0.2, 1.0]
      ],
      tickers: ['NVDA', 'MSFT', 'VTI', 'BND'],
      drawdownSeries: [
        { name: 'Drawdown', data: [0, -2, -5, -4, -8, -12, -10, -11, -9, -5, -2, 0] }
      ],
      historicalEvents: [
        { name: 'COVID-19 (Mar 2020)', impact: '-28.5%', outcome: 'Recuperación en 6 meses' },
        { name: 'Guerra Ucrania (Feb 2022)', impact: '-12.2%', outcome: 'Recuperación en 14 meses' }
      ]
    })
    setLoading(false)
  }

  const chartOptions: any = {
    chart: { type: 'area', toolbar: { show: false }, background: 'transparent' },
    stroke: { curve: 'straight', width: 2 },
    colors: ['#ef4444'],
    fill: { 
      type: 'gradient',
      gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0 }
    },
    xaxis: { labels: { show: false } },
    yaxis: { labels: { style: { colors: '#71717a' } } },
    theme: { mode: 'dark' }
  }

  return (
    <div className="card" style={{ maxWidth: '1100px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <ShieldAlert size={24} className="text-secondary" />
          <h3 style={{ margin: 0 }}>Análisis de Riesgo & Estrés</h3>
          <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Análisis profundo de métricas de riesgo: Volatilidad, Drawdown máximo, Ratio de Sharpe y Sortino.</p>
        </div>
        {!data && (
          <button className="btn btn-primary" onClick={handleRunAnalysis} disabled={loading}>
            {loading ? 'Calculando Matriz...' : 'Ejecutar Análisis de Riesgo'}
          </button>
        )}
      </div>

      {!data && !loading && (
        <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--muted)' }}>
          <Binary size={48} style={{ opacity: 0.1, marginBottom: '1rem' }} />
          <p>Ejecuta el análisis para visualizar correlaciones y Value-at-Risk</p>
        </div>
      )}

      {data && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div className="card">
              <h4 style={{ marginBottom: '1rem' }}>Curva de Drawdown Histórico</h4>
              <div style={{ height: '250px' }}>
                <Chart options={chartOptions} series={data.drawdownSeries} type="area" height="100%" />
              </div>
            </div>

            <div className="card">
              <h4 style={{ marginBottom: '1.5rem' }}>Matriz de Correlación</h4>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${data.tickers.length + 1}, 1fr)`, gap: '4px' }}>
                <div />
                {data.tickers.map((t: string) => <div key={t} style={{ textAlign: 'center', fontSize: '0.75rem', fontWeight: 700 }}>{t}</div>)}
                {data.tickers.map((t1: string, i: number) => (
                  <React.Fragment key={t1}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center' }}>{t1}</div>
                    {data.correlationMatrix[i].map((val: number, j: number) => (
                      <div 
                        key={j} 
                        style={{ 
                          aspectRatio: '1', 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center', 
                          fontSize: '0.75rem', 
                          background: `rgba(99, 102, 241, ${val})`,
                          borderRadius: '4px',
                          color: val > 0.6 ? 'white' : 'var(--muted)'
                        }}
                      >
                        {val.toFixed(2)}
                      </div>
                    ))}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="card premium-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <p className="stat-label">Value-at-Risk (95%)</p>
                <Info size={16} style={{ color: 'var(--muted)' }} />
              </div>
              <p className="stat-value" style={{ color: 'var(--accent)' }}>{data.var}%</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.5rem' }}>
                Existe un 5% de probabilidad de perder más de {data.var}% en un día.
              </p>
            </div>

            <div className="card">
              <h4 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} /> Impacto de Eventos
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {data.historicalEvents.map((e: any) => (
                  <div key={e.name} style={{ fontSize: '0.8125rem', padding: '0.75rem', background: 'var(--glass)', borderRadius: '0.5rem' }}>
                    <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{e.name}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--secondary)' }}>Máx Caída: {e.impact}</span>
                      <span style={{ color: 'var(--muted)' }}>{e.outcome}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
