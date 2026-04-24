"use client"

import React, { useState } from 'react'
import { 
  LayoutDashboard, 
  UserCircle, 
  Briefcase, 
  Layers, 
  Target, 
  Split, 
  ShieldAlert, 
  BarChart, 
  Globe, 
  Settings, 
  Construction, 
  Scan
} from 'lucide-react'

import Dashboard from '@/components/Dashboard'
import PortfolioBuilder from '@/components/PortfolioBuilder'
import PortfolioScanner from '@/components/PortfolioScanner'
import InvestorProfile from '@/components/InvestorProfile'
import ReplicativePortfolios from '@/components/ReplicativePortfolios'
import LazyPortfolios from '@/components/LazyPortfolios'
import GoalModeler from '@/components/GoalModeler'
import PortfolioComparator from '@/components/PortfolioComparator'
import RiskAnalytics from '@/components/RiskAnalytics'
import MonteCarloSimulation from '@/components/MonteCarloSimulation'
import MarketVision from '@/components/MarketVision'
import DynamicManagement from '@/components/DynamicManagement'

export default function App() {
  const [view, setView] = useState('dashboard')

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { id: 'profile', label: 'Perfil Inversor', icon: <UserCircle size={18} /> },
    { id: 'replicative', label: 'Replicar Fondos', icon: <Briefcase size={18} /> },
    { id: 'lazy', label: 'Carteras Lazy', icon: <Layers size={18} /> },
    { id: 'goals', label: 'Objetivos', icon: <Target size={18} /> },
    { id: 'comparator', label: 'Comparador', icon: <Split size={18} /> },
    { id: 'risk', label: 'Riesgo & Estrés', icon: <ShieldAlert size={18} /> },
    { id: 'montecarlo', label: 'Monte Carlo', icon: <BarChart size={18} /> },
    { id: 'market', label: 'Mercado', icon: <Globe size={18} /> },
    { id: 'management', label: 'Gestión Dinámica', icon: <Settings size={18} /> },
    { id: 'builder', label: 'Builder', icon: <Construction size={18} /> },
    { id: 'scanner', label: 'Scanner', icon: <Scan size={18} /> },
  ]

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <div style={{ padding: '0 1rem 2rem', borderBottom: '1px solid #1f2937', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 900, letterSpacing: '-0.05em' }}>QUANT<span style={{ color: 'var(--primary)' }}>FOLIO</span></h2>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {navItems.map((item) => (
            <button 
              key={item.id}
              onClick={() => setView(item.id)} 
              className={`nav-item ${view === item.id ? 'active' : ''}`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        {view === 'dashboard' && <Dashboard />}
        {view === 'profile' && <InvestorProfile />}
        {view === 'replicative' && <ReplicativePortfolios />}
        {view === 'lazy' && <LazyPortfolios />}
        {view === 'goals' && <GoalModeler />}
        {view === 'comparator' && <PortfolioComparator />}
        {view === 'risk' && <RiskAnalytics />}
        {view === 'montecarlo' && <MonteCarloSimulation />}
        {view === 'market' && <MarketVision />}
        {view === 'management' && <DynamicManagement />}
        {view === 'builder' && <PortfolioBuilder />}
        {view === 'scanner' && <PortfolioScanner />}
      </main>
    </div>
  )
}
