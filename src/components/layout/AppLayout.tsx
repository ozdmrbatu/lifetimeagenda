'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/lib/store';
import {
    LayoutDashboard, CheckSquare, Calendar, Wallet, Target,
    StickyNote, Bell, Settings, Plus, ChevronRight, Sun, Moon,
    Menu, X, ListTodo, PiggyBank, FileText, Focus
} from 'lucide-react';
import FocusMode from '../focus/FocusMode';
import DarkVeil from '../ui/DarkVeil';

type Page = 'dashboard' | 'tasks' | 'calendar' | 'finance' | 'goals' | 'notes' | 'reminders' | 'settings';

interface AppLayoutProps {
    children: (activePage: Page, setActivePage: (p: Page) => void, openModal: string | null, setOpenModal: (m: string | null) => void) => React.ReactNode;
}

const sidebarItems: { id: Page; label: string; icon: React.ReactNode; section?: string }[] = [
    { id: 'dashboard', label: 'Ana Panel', icon: <LayoutDashboard />, section: 'GENEL' },
    { id: 'tasks', label: 'Görevler', icon: <CheckSquare /> },
    { id: 'calendar', label: 'Takvim', icon: <Calendar /> },
    { id: 'finance', label: 'Finans', icon: <Wallet />, section: 'FİNANS' },
    { id: 'goals', label: 'Hedefler', icon: <Target /> },
    { id: 'notes', label: 'Notlar', icon: <StickyNote />, section: 'DİĞER' },
    { id: 'reminders', label: 'Hatırlatmalar', icon: <Bell /> },
    { id: 'settings', label: 'Ayarlar', icon: <Settings />, section: 'SİSTEM' },
];

const mobileNavItems: { id: Page; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Panel', icon: <LayoutDashboard /> },
    { id: 'tasks', label: 'Görevler', icon: <CheckSquare /> },
    { id: 'finance', label: 'Finans', icon: <Wallet /> },
    { id: 'notes', label: 'Notlar', icon: <StickyNote /> },
    { id: 'settings', label: 'Ayarlar', icon: <Settings /> },
];

export default function AppLayout({ children }: AppLayoutProps) {
    const { state, dispatch } = useApp();
    const [activePage, setActivePage] = useState<Page>('dashboard');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [fabOpen, setFabOpen] = useState(false);
    const [isFocusMode, setIsFocusMode] = useState(false);
    const [openModal, setOpenModal] = useState<string | null>(null);
    const [isScrolled, setIsScrolled] = useState(false);

    const theme = state.user?.settings?.theme || 'dark';

    const toggleTheme = () => {
        dispatch({
            type: 'SET_THEME',
            payload: theme === 'dark' ? 'light' : 'dark'
        });
    };

    // Scroll detection for sticky header effect
    useEffect(() => {
        const mainContent = document.querySelector('.main-content');
        if (!mainContent) return;

        const handleScroll = () => {
            const scrollTop = mainContent.scrollTop;
            setIsScrolled(scrollTop > 20);
        };

        mainContent.addEventListener('scroll', handleScroll, { passive: true });
        return () => mainContent.removeEventListener('scroll', handleScroll);
    }, []);

    // Reset scroll state on page change
    useEffect(() => {
        setIsScrolled(false);
        const mainContent = document.querySelector('.main-content');
        if (mainContent) {
            mainContent.scrollTop = 0;
        }
    }, [activePage]);

    // Close sidebar on page change (mobile)
    useEffect(() => {
        setSidebarOpen(false);
        setFabOpen(false);
    }, [activePage]);

    // Close fab on click outside
    useEffect(() => {
        if (fabOpen) {
            const handler = () => setFabOpen(false);
            setTimeout(() => document.addEventListener('click', handler), 0);
            return () => document.removeEventListener('click', handler);
        }
    }, [fabOpen]);

    if (!state.initialized) {
        return (
            <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                minHeight: '100vh', background: 'var(--bg-primary)'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <img
                        src="/app-icon.png"
                        alt="Lifetime Agenda"
                        style={{
                            width: 64, height: 64, borderRadius: 16,
                            margin: '0 auto 16px',
                            animation: 'pulse 2s infinite',
                            display: 'block'
                        }}
                    />
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Yükleniyor...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="app-layout">
            {/* Sidebar Overlay (mobile) */}
            {sidebarOpen && (
                <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
            )}

            {/* Sidebar */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-logo">
                    <img src="/app-icon.png" alt="Lifetime Agenda" className="sidebar-logo-icon" style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover' }} />
                    <h1>Lifetime Agenda</h1>
                </div>

                <nav className="sidebar-nav">
                    {sidebarItems.map((item) => (
                        <React.Fragment key={item.id}>
                            {item.section && (
                                <div className="sidebar-section-label">{item.section}</div>
                            )}
                            <button
                                className={`sidebar-link ${activePage === item.id ? 'active' : ''}`}
                                onClick={() => setActivePage(item.id)}
                            >
                                {item.icon}
                                <span>{item.label}</span>
                                {item.id === 'tasks' && (
                                    <span style={{
                                        marginLeft: 'auto',
                                        fontSize: '0.72rem',
                                        background: activePage === item.id ? 'rgba(255,255,255,0.2)' : 'var(--bg-tertiary)',
                                        padding: '2px 8px',
                                        borderRadius: 6,
                                        fontWeight: 700
                                    }}>
                                        {state.tasks.filter(t => !t.archived && t.status !== 'done').length}
                                    </span>
                                )}
                            </button>
                        </React.Fragment>
                    ))}

                    <button
                        className="sidebar-link"
                        onClick={() => setIsFocusMode(true)}
                        style={{ color: 'var(--accent-primary)', background: 'rgba(99, 102, 241, 0.1)' }}
                    >
                        <Focus />
                        <span>Odak Modu</span>
                    </button>

                    <div
                        className="sidebar-link"
                        onClick={toggleTheme}
                        style={{ justifyContent: 'space-between', cursor: 'pointer' }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
                            <span>{theme === 'dark' ? 'Karanlık Mod' : 'Aydınlık Mod'}</span>
                        </div>
                        <div className={`theme-switch ${theme === 'dark' ? 'active' : ''}`}>
                            <div className="switch-handle" />
                        </div>
                    </div>
                </nav>

                <div className="sidebar-bottom">
                    <div className="sidebar-user">
                        <div className="sidebar-avatar">
                            {state.user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="sidebar-user-info">
                            <span className="sidebar-user-name">{state.user.name}</span>
                            <span className="sidebar-user-email">{state.user.email}</span>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                {/* Sticky Header */}
                <div className={`page-header ${isScrolled ? 'scrolled' : ''}`}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <button
                            className="btn btn-ghost btn-icon"
                            onClick={() => setSidebarOpen(true)}
                            style={{ display: 'none' }}
                            id="mobile-menu-btn"
                        >
                            <Menu size={20} />
                        </button>
                        <div>
                            <h2 className="page-title">
                                {sidebarItems.find(i => i.id === activePage)?.label || 'Ana Panel'}
                            </h2>
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {activePage === 'tasks' && (
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={() => setOpenModal('task')}
                            >
                                <Plus size={16} /> Görev Ekle
                            </button>
                        )}
                        {activePage === 'finance' && (
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={() => setOpenModal('transaction')}
                            >
                                <Plus size={16} /> İşlem Ekle
                            </button>
                        )}
                        {activePage === 'goals' && (
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={() => setOpenModal('goal')}
                            >
                                <Plus size={16} /> Hedef Ekle
                            </button>
                        )}
                        {activePage === 'notes' && (
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={() => setOpenModal('note')}
                            >
                                <Plus size={16} /> Not Ekle
                            </button>
                        )}
                        {activePage === 'reminders' && (
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={() => setOpenModal('reminder')}
                            >
                                <Plus size={16} /> Hatırlatma
                            </button>
                        )}
                    </div>
                </div >

                <div className="page-body">
                    {children(activePage, setActivePage, openModal, setOpenModal)}
                </div>
            </main >

            {/* Mobile Bottom Nav */}
            < nav className="mobile-nav" >
                <div className="mobile-nav-inner">
                    {mobileNavItems.map((item) => (
                        <button
                            key={item.id}
                            className={`mobile-nav-item ${activePage === item.id ? 'active' : ''}`}
                            onClick={() => setActivePage(item.id)}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>
            </nav >

            {/* Mobile FAB */}
            < button
                className="mobile-fab"
                onClick={(e) => { e.stopPropagation(); setFabOpen(!fabOpen); }}
            >
                {fabOpen ? <X size={24} /> : <Plus size={24} />}
            </button >

            {/* FAB Menu */}
            < div className={`mobile-fab-menu ${fabOpen ? 'show' : ''}`} onClick={e => e.stopPropagation()} >
                <button className="fab-menu-item" onClick={() => { setOpenModal('task'); setFabOpen(false); }}>
                    <ListTodo size={18} /> Görev Ekle
                </button>
                <button className="fab-menu-item" onClick={() => { setOpenModal('transaction'); setFabOpen(false); }}>
                    <Wallet size={18} /> İşlem Ekle
                </button>
                <button className="fab-menu-item" onClick={() => { setOpenModal('note'); setFabOpen(false); }}>
                    <FileText size={18} /> Not Ekle
                </button>
                <button className="fab-menu-item" onClick={() => { setOpenModal('reminder'); setFabOpen(false); }}>
                    <Bell size={18} /> Hatırlatma
                </button>
            </div >

            <style jsx>{`
        .theme-switch {
          width: 40px;
          height: 22px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          border-radius: 20px;
          position: relative;
          transition: all 0.3s ease;
          flex-shrink: 0;
        }
        .theme-switch.active {
          background: var(--accent-primary);
          border-color: var(--accent-primary);
        }
        .switch-handle {
          width: 18px;
          height: 18px;
          background: var(--text-secondary);
          border-radius: 50%;
          position: absolute;
          top: 1px;
          left: 1px;
          transition: all 0.3s cubic-bezier(0.4, 0.0, 0.2, 1);
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .theme-switch.active .switch-handle {
          background: white;
          transform: translateX(18px);
        }
        
        @media (max-width: 768px) {
          #mobile-menu-btn {
            display: flex !important;
          }
        }
      `}</style>

            {/* Focus Mode Overlay */}
            {isFocusMode && <FocusMode onExit={() => setIsFocusMode(false)} />}
        </div >
    );
}
