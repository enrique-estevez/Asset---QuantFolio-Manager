"use client"

import React, { useState } from 'react'
import { RefreshCcw, LayoutGrid, AlertCircle, CheckCircle2, ArrowRight, Zap } from 'lucide-react'

export default function DynamicManagement() {
  const [loading, setLoading] = useState(false)
  const [rebalanced, setRebalanced] = useState(false)

  const currentAllocation = [
    { ticker: 'AAPL', current: 25, target: 20, drift: +5 },
    { ticker: 'MSFT', current: 22, target: 20, drift: +2 },
    { ticker: 'VTI', current: 38, target: 45, drift: -7 },
    { ticker: 'BND', current: 15, target: 15, drift: 0 }
  ]

  const handleRebalance = async () => {
    setLoading(true)
    await new Promise(r => setTimeout(r, 2000))
    setRebalanced(true)
    setLoading(false)
  }

  return (
    <div className="card" style={{ maxWidth: '900px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <RefreshCcw size={24} className="text-primary" />
          <h3 style={{ margin: 0 }}>Gestión Dinámica & Rebalanceo</h3>
          <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Lógica de reequilibrio inteligente y alertas de desviación de pesos objetivo.</p>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={handleRebalance} 
          disabled={loading || rebalanced}
        >
          {loading ? 'Generando Órdenes...' : rebalanced ? 'Cartera Alineada' : 'Ejecutar Rebalanceo Táctico'}
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="card" style={{ background: 'rgba(99, 102, 241, 0.05)', border: '1px solid var(--primary-glow)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <AlertCircle size={18} className="text-primary" />
            <h4 style={{ margin: 0 }}>Estado de Deriva (Drift)</h4>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>
            Tu cartera actual se ha desviado un <span style={{ color: 'var(--accent)', fontWeight: 700 }}>7.5%</span> de su objetivo táctico debido a movimientos de mercado.
          </p>
        </div>

        <div className="card">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '0.75rem' }}>Activo</th>
                <th style={{ padding: '0.75rem' }}>Actual %</th>
                <th style={{ padding: '0.75rem' }}>Objetivo %</th>
                <th style={{ padding: '0.75rem' }}>Deriva</th>
                <th style={{ padding: '0.75rem' }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {currentAllocation.map(a => (
                <tr key={a.ticker} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.75rem', fontWeight: 700 }}>{a.ticker}</td>
                  <td style={{ padding: '0.75rem' }}>{a.current}%</td>
                  <td style={{ padding: '0.75rem' }}>{a.target}%</td>
                  <td style={{ padding: '0.75rem', color: a.drift > 0 ? 'var(--secondary)' : a.drift < 0 ? '#ef4444' : 'var(--muted)' }}>
                    {a.drift > 0 ? `+${a.drift}%` : `${a.drift}%`}
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    {a.drift > 3 ? (
                      <span style={{ color: '#ef4444', fontSize: '0.75rem', fontWeight: 600 }}>VENDER</span>
                    ) : a.drift < -3 ? (
                      <span style={{ color: 'var(--secondary)', fontSize: '0.75rem', fontWeight: 600 }}>COMPRAR</span>
                    ) : (
                      <span style={{ color: 'var(--muted)', fontSize: '0.75rem' }}>MANTENER</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {rebalanced && (
          <div className="card" style={{ border: '1px solid var(--secondary)', background: 'rgba(16, 185, 129, 0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--secondary)' }}>
              <CheckCircle2 size={24} />
              <div>
                <h4 style={{ margin: 0 }}>Órdenes de Rebalanceo Propuestas</h4>
                <p style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>Estas órdenes están listas para ser validadas en Interactive Brokers.</p>
              </div>
            </div>
            
            <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', padding: '0.5rem', borderBottom: '1px dashed var(--border)' }}>
                <span>SELL 5.0% AAPL (~$62,000)</span>
                <span className="text-secondary">LISTO</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', padding: '0.5rem', borderBottom: '1px dashed var(--border)' }}>
                <span>BUY 7.0% VTI (~$86,800)</span>
                <span className="text-secondary">LISTO</span>
              </div>
            </div>

            <button className="btn btn-primary" style={{ width: '100%', marginTop: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              Validar en IBKR (Modo Asesor) <Zap size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
