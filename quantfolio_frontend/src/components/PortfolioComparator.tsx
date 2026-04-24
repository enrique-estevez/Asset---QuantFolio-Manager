"use client"

import React, { useState } from 'react'
import { Split, Trophy, AlertCircle, ArrowLeftRight, TrendingUp, ShieldAlert, Zap } from 'lucide-react'
import dynamic from 'next/dynamic'

// Dynamically import ApexCharts to avoid SSR issues
const Chart = dynamic(() => import('react-apexcharts'), { ssr: false })

export default function PortfolioComparator() {
  const [loading, setLoading] = useState(false)
  const [comparison, setComparison] = useState<any>(null)

  const handleCompare = async () => {
    setLoading(true)
    // Simulated comparison logic
    await new Promise(r => setTimeout(r, 1500))
    setComparison({
      winner: 'Evoquantic Alpha',
      reason: 'Mejor retorno ajustado por riesgo (Sharpe 1.8 vs 1.2) con un drawdown 15% menor.',
      portfolios: [
        { name: 'Cartera Actual', return: 12.5, sharpe: 1.2, dd: 18.2, color: 'var(--muted)' },
        { name: 'Evoquantic Alpha', return: 15.8, sharpe: 1.8, dd: 12.5, color: 'var(--primary)' }
      ],
      series: [
        { name: 'Cartera Actual', data: [100, 102, 101, 105, 104, 108, 107, 110, 112] },
        { name: 'Evoquantic Alpha', data: [100, 103, 105, 108, 110, 115, 114, 118, 125] }
      ],
      swapSuggestion: {
        out: 'INTC',
        in: 'AVGO',
        reason: 'Broadcom presenta mejores fundamentales de crecimiento y menor correlación con el resto de la cartera tecnológica.'
      }
    })
    setLoading(false)
  }

  const chartOptions: any = {
    chart: { type: 'line', toolbar: { show: false }, background: 'transparent' },
    stroke: { curve: 'smooth', width: 3 },
    colors: ['#71717a', '#6366f1'],
    xaxis: { labels: { show: false }, axisBorder: { show: false } },
    yaxis: { labels: { style: { colors: '#71717a' } } },
    grid: { borderColor: 'var(--border)', strokeDashArray: 4 },
    legend: { show: true, labels: { colors: 'white' } },
    theme: { mode: 'dark' }
  }

  return (
    <div className="card" style={{ maxWidth: '1000px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Split size={24} className="text-primary" />
          <h3 style={{ margin: 0 }}>Comparador & Optimizador</h3>
          <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Compara dos carteras frente a frente para analizar rentabilidad corregida por riesgo y correlación.</p>
        </div>
        {!comparison && (
          <button className="btn btn-primary" onClick={handleCompare} disabled={loading}>
            {loading ? 'Calculando Correlaciones...' : 'Comparar Portafolios'}
          </button>
        )}
      </div>

      {!comparison && !loading && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', textAlign: 'center' }}>
          <div className="card" style={{ padding: '2rem', borderStyle: 'dashed' }}>
            <p className="stat-label">Cartera A (Referencia)</p>
            <p style={{ marginTop: '1rem' }}>S&P 500 o Cartera Actual</p>
          </div>
          <div className="card" style={{ padding: '2rem', borderStyle: 'dashed' }}>
            <p className="stat-label">Cartera B (Evoquantic)</p>
            <p style={{ marginTop: '1rem' }}>Propuesta Generada</p>
          </div>
        </div>
      )}

      {comparison && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div className="card premium-card" style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
            <div style={{ background: 'var(--secondary)', padding: '1rem', borderRadius: '50%', color: 'white' }}>
              <Trophy size={32} />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '1.25rem' }}>Ganador: {comparison.winner}</h4>
              <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>{comparison.reason}</p>
            </div>
          </div>

          <div className="card" style={{ height: '350px' }}>
            <Chart options={chartOptions} series={comparison.series} type="line" height="100%" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            {comparison.portfolios.map((p: any) => (
              <div key={p.name} className="card">
                <p className="stat-label" style={{ color: p.color }}>{p.name}</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>{p.return}%</span>
                    <p style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Retorno</p>
                  </div>
                  <div>
                    <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>{p.sharpe}</span>
                    <p style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Sharpe</p>
                  </div>
                  <div>
                    <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>{p.dd}%</span>
                    <p style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Max DD</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ border: '1px solid var(--accent)', background: 'rgba(245, 158, 11, 0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: 'var(--accent)' }}>
              <Zap size={20} />
              <h4 style={{ margin: 0 }}>Sugerencia de Intercambio (Swap)</h4>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontWeight: 700, color: 'var(--muted)', textDecoration: 'line-through' }}>{comparison.swapSuggestion.out}</span>
                <p style={{ fontSize: '0.75rem' }}>Vender</p>
              </div>
              <ArrowLeftRight size={24} style={{ color: 'var(--muted)' }} />
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontWeight: 700, color: 'var(--secondary)' }}>{comparison.swapSuggestion.in}</span>
                <p style={{ fontSize: '0.75rem' }}>Comprar</p>
              </div>
              <div style={{ flex: 1, fontSize: '0.8125rem', borderLeft: '1px solid var(--border)', paddingLeft: '1.5rem' }}>
                {comparison.swapSuggestion.reason}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
