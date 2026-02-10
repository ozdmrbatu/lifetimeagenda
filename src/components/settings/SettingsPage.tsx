'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import { Theme } from '@/lib/types';
import {
    Sun, Moon, User, Bell, Palette, Database, RotateCcw,
    Save, Shield, Mail, DollarSign, Target
} from 'lucide-react';

export default function SettingsPage() {
    const { state, dispatch } = useApp();
    const { user } = state;

    const [name, setName] = useState(user.name);
    const [email, setEmail] = useState(user.email);
    const [monthlyIncome, setMonthlyIncome] = useState(user.settings.monthlyIncomeEstimate.toString());
    const [mainGoal, setMainGoal] = useState(user.settings.mainGoal);
    const [notifications, setNotifications] = useState(user.settings.notificationEnabled);
    const [emailNotif, setEmailNotif] = useState(user.settings.emailNotificationEnabled);
    const [saved, setSaved] = useState(false);

    const theme = user.settings.theme;

    const handleSave = () => {
        dispatch({ type: 'UPDATE_USER', payload: { name, email } });
        dispatch({
            type: 'UPDATE_SETTINGS',
            payload: {
                monthlyIncomeEstimate: parseFloat(monthlyIncome) || 0,
                mainGoal,
                notificationEnabled: notifications,
                emailNotificationEnabled: emailNotif,
            }
        });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    const toggleTheme = () => {
        dispatch({ type: 'SET_THEME', payload: theme === 'dark' ? 'light' : 'dark' });
    };

    const handleReset = () => {
        if (window.confirm('Tüm veriler silinecek ve varsayılan veriler yüklenecek. Emin misiniz?')) {
            localStorage.removeItem('lifetime-agenda-data');
            dispatch({ type: 'RESET_DATA' });
            window.location.reload();
        }
    };

    return (
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
            {/* Theme */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <Palette size={20} style={{ color: 'var(--accent-primary)' }} />
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Görünüm</h3>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                    <button
                        className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => dispatch({ type: 'SET_THEME', payload: 'light' })}
                        style={{ flex: 1 }}
                    >
                        <Sun size={16} /> Açık Tema
                    </button>
                    <button
                        className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => dispatch({ type: 'SET_THEME', payload: 'dark' })}
                        style={{ flex: 1 }}
                    >
                        <Moon size={16} /> Koyu Tema
                    </button>
                </div>
            </div>

            {/* Profile */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <User size={20} style={{ color: 'var(--accent-primary)' }} />
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Profil</h3>
                </div>
                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">İsim</label>
                        <input className="form-input" value={name} onChange={e => setName(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">E-posta</label>
                        <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} />
                    </div>
                </div>
            </div>

            {/* Financial Settings */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <DollarSign size={20} style={{ color: 'var(--accent-primary)' }} />
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Finansal Ayarlar</h3>
                </div>
                <div className="form-group">
                    <label className="form-label">Aylık Tahmini Gelir (₺)</label>
                    <input
                        className="form-input"
                        type="number"
                        value={monthlyIncome}
                        onChange={e => setMonthlyIncome(e.target.value)}
                    />
                </div>
            </div>

            {/* Goals */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <Target size={20} style={{ color: 'var(--accent-primary)' }} />
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Ana Hedef</h3>
                </div>
                <div className="form-group">
                    <textarea
                        className="form-textarea"
                        value={mainGoal}
                        onChange={e => setMainGoal(e.target.value)}
                        placeholder="Ana hedefiniz..."
                        rows={2}
                    />
                </div>
            </div>

            {/* Notifications */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <Bell size={20} style={{ color: 'var(--accent-primary)' }} />
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Bildirimler</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.9rem' }}>
                        <input
                            type="checkbox"
                            checked={notifications}
                            onChange={e => setNotifications(e.target.checked)}
                            style={{ width: 18, height: 18 }}
                        />
                        Uygulama içi bildirimler
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.9rem' }}>
                        <input
                            type="checkbox"
                            checked={emailNotif}
                            onChange={e => setEmailNotif(e.target.checked)}
                            style={{ width: 18, height: 18 }}
                        />
                        <Mail size={16} /> E-posta bildirimleri
                    </label>
                </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={handleSave} style={{ flex: 1 }}>
                    <Save size={16} /> {saved ? '✅ Kaydedildi!' : 'Ayarları Kaydet'}
                </button>
                <button className="btn btn-danger" onClick={handleReset}>
                    <RotateCcw size={16} /> Verileri Sıfırla
                </button>
            </div>

            {/* App Info */}
            <div style={{
                marginTop: 32, padding: 20, borderRadius: 12,
                background: 'var(--bg-tertiary)', textAlign: 'center'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 8 }}>
                    <img src="/app-icon.png" alt="Lifetime Agenda" style={{ width: 36, height: 36, borderRadius: 8 }} />
                    <span style={{ fontSize: '1.2rem', fontWeight: 700 }}>Lifetime Agenda</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)' }}>
                    v1.0.0 • All data is stored in your browser
                </div>
            </div>
        </div>
    );
}
