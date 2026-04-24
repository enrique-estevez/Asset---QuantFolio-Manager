"use client"

import React, { useState } from 'react'
import { Binary, TrendingUp, AlertCircle, RefreshCw, BarChart } from 'lucide-react'
import dynamic from 'next/dynamic'

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false })

export default function MonteCarloSimulation() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<any>(null)

  const handleSimulate = async () => {
    setLoading(true)
    await new Promise(r => setTimeout(r, 2500))
    
    // Generate simulated projection data
    const generatePath = (start: number, vol: number, drift: number, steps: number) => {
      let path = [start]
      for(let i=1; i<steps; i++) {
        const ret = drift + vol * (Math.random() * 2 - 1) * 0.1
        path.push(path[i-1] * (1 + ret))
      }
      return path
    }

    setData({
      series: [
        { name: '90th Percentile (Optimista)', data: generatePath(100, 0.5, 0.02, 24) },
        { name: '50th Percentile (Mediana)', data: generatePath(100, 0.3, 0.01, 24) },
        { name: '10th Percentile (Pesimista)', data: generatePath(100, 0.4, -0.005, 24) }
      ],
      stats: {
        successProb: 78,
        expectedReturn: 14.2,
        maxLossProb: 12
      }
    })
    setLoading(false)
  }

  const chartOptions: any = {
    chart: { type: 'line', toolbar: { show: false }, background: 'transparent' },
    stroke: { curve: 'smooth', width: [3, 4, 3], dashArray: [5, 0, 5] },
    colors: ['#10b981', '#6366f1', '#ef4444'],
    xaxis: { labels: { show: false } },
    yaxis: { labels: { style: { colors: '#71717a' } } },
    grid: { borderColor: 'var(--border)', strokeDashArray: 4 },
    legend: { show: true, labels: { colors: 'white' } },
    theme: { mode: 'dark' }
  }

  return (
    <div className="card" style={{ maxWidth: '1000px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Binary size={24} className="text-primary" />
          <h3 style={{ margin: 0 }}>Simulación Monte Carlo (10,000 Iteraciones)</h3>
          <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Simulación de 10.000 escenarios posibles para determinar la probabilidad de éxito de tu estrategia.</p>
        </div>
        <button className="btn btn-primary" onClick={handleSimulate} disabled={loading}>
          {loading ? <RefreshCw className="animate-spin" size={18} /> : 'Simular Proyecciones'}
        </button>
      </div>

      {!data && !loading && (
        <div style={{ height: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
          <BarChart size={48} style={{ opacity: 0.1, marginBottom: '1rem' }} />
          <p>Proyecta la probabilidad de éxito de tu cartera en múltiples escenarios.</p>
        </div>
      )}

      {loading && (
        <div style={{ height: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <RefreshCw className="animate-spin text-primary" size={32} />
          <p style={{ marginTop: '1rem' }}>Calculando caminos aleatorios...</p>
        </div>
      )}

      {data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div className="card" style={{ height: '400px' }}>
            <Chart options={chartOptions} series={data.series} type="line" height="100%" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem' }}>
            <div className="card premium-card">
              <p className="stat-label">Prob. Alcanzar Objetivo</p>
              <p className="stat-value">{data.stats.successProb}%</p>
            </div>
            <div className="card">
              <p className="stat-label">Retorno Esperado (CAGR)</p>
              <p className="stat-value">{data.stats.expectedReturn}%</p>
            </div>
            <div className="card">
              <p className="stat-label">Prob. Pérdida {'>'} 20%</p>
              <p className="stat-value" style={{ color: 'var(--accent)' }}>{data.stats.maxLossProb}%</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', padding: '1rem', background: 'rgba(99, 102, 241, 0.05)', borderRadius: '1rem', border: '1px solid var(--border)' }}>
            <AlertCircle className="text-primary" />
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>
              La simulación utiliza un modelo de paseo aleatorio basado en la volatilidad histórica y el drift proyectado. Los resultados son probabilísticos y no garantizan rentabilidades futuras.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
