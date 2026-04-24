"use client"

import React, { useState } from 'react'
import { Plus, Trash2, Save, Search } from 'lucide-react'

export default function PortfolioBuilder() {
  const [items, setItems] = useState([{ ticker: '', weight: 0 }])
  
  const addItem = () => setItems([...items, { ticker: '', weight: 0 }])
  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index))
  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }
    setItems(newItems)
  }

  return (
    <div className="card" style={{ maxWidth: '800px', margin: '2rem auto' }}>
      <h3>Portfolio Builder</h3>
      <p style={{ color: 'var(--muted)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>Constructor manual de carteras con búsqueda de activos y ajuste preciso de pesos dinámicos.</p>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {items.map((item, index) => (
          <div key={index} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ flex: 2, position: 'relative' }}>
              <input 
                type="text" 
                placeholder="Ticker (e.g. NVDA)" 
                value={item.ticker}
                onChange={(e) => updateItem(index, 'ticker', e.target.value.toUpperCase())}
                style={{ 
                  width: '100%', 
                  padding: '0.75rem', 
                  background: 'var(--background)', 
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  color: 'white'
                }} 
              />
            </div>
            <div style={{ flex: 1 }}>
              <input 
                type="number" 
                placeholder="Weight %" 
                value={item.weight}
                onChange={(e) => updateItem(index, 'weight', parseFloat(e.target.value))}
                style={{ 
                  width: '100%', 
                  padding: '0.75rem', 
                  background: 'var(--background)', 
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  color: 'white'
                }} 
              />
            </div>
            <button onClick={() => removeItem(index)} className="btn" style={{ padding: '0.75rem' }}>
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between' }}>
        <button onClick={addItem} className="btn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Add Asset
        </button>
        <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Save size={18} /> Save & Run Backtest
        </button>
      </div>
      
      <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--glass)', borderRadius: '0.5rem' }}>
        <p style={{ fontSize: '0.875rem' }}>
          Total Weight: <span style={{ color: items.reduce((a, b) => a + (b.weight || 0), 0) === 100 ? 'var(--secondary)' : 'var(--accent)' }}>
            {items.reduce((a, b) => a + (b.weight || 0), 0)}%
          </span>
        </p>
      </div>
    </div>
  )
}
