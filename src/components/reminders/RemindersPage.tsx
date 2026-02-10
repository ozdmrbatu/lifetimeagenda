'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { Reminder, RepeatRule } from '@/lib/types';
import { formatDateTime, formatDate } from '@/lib/utils';
import Modal from '@/components/ui/Modal';
import {
    Plus, Search, Bell, BellOff, Check, Trash2, Edit2, Clock, Calendar, Repeat
} from 'lucide-react';

interface RemindersPageProps {
    openModal: string | null;
    setOpenModal: (m: string | null) => void;
}

export default function RemindersPage({ openModal, setOpenModal }: RemindersPageProps) {
    const { state, addReminder, dispatch } = useApp();
    const { reminders } = state;

    const [searchQ, setSearchQ] = useState('');
    const [showCompleted, setShowCompleted] = useState(false);
    const [editReminder, setEditReminder] = useState<Reminder | null>(null);

    // Form
    const [formTitle, setFormTitle] = useState('');
    const [formDesc, setFormDesc] = useState('');
    const [formDate, setFormDate] = useState('');
    const [formTime, setFormTime] = useState('09:00');
    const [formRepeat, setFormRepeat] = useState<RepeatRule>('none');

    const now = new Date();

    const filteredReminders = useMemo(() => {
        let filtered = reminders.filter(r => showCompleted ? r.completed : !r.completed);

        if (searchQ) {
            const q = searchQ.toLowerCase();
            filtered = filtered.filter(r =>
                r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
            );
        }

        filtered.sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
        return filtered;
    }, [reminders, searchQ, showCompleted]);

    // Group by: today, tomorrow, this week, later
    const grouped = useMemo(() => {
        const todayStr = now.toISOString().split('T')[0];
        const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];
        const weekEnd = new Date(now); weekEnd.setDate(now.getDate() + 7);

        const groups: { label: string; emoji: string; items: Reminder[] }[] = [
            { label: 'Gecikmiş', emoji: '🚨', items: [] },
            { label: 'Bugün', emoji: '📌', items: [] },
            { label: 'Yarın', emoji: '📅', items: [] },
            { label: 'Bu Hafta', emoji: '📋', items: [] },
            { label: 'Daha Sonra', emoji: '🗓', items: [] },
        ];

        filteredReminders.forEach(r => {
            const rDate = r.datetime.split('T')[0];
            const rDateTime = new Date(r.datetime);

            if (rDateTime < now && !r.completed) groups[0].items.push(r);
            else if (rDate === todayStr) groups[1].items.push(r);
            else if (rDate === tomorrowStr) groups[2].items.push(r);
            else if (rDateTime <= weekEnd) groups[3].items.push(r);
            else groups[4].items.push(r);
        });

        return groups.filter(g => g.items.length > 0);
    }, [filteredReminders, now]);

    const openForm = (reminder?: Reminder) => {
        if (reminder) {
            setEditReminder(reminder);
            setFormTitle(reminder.title);
            setFormDesc(reminder.description);
            const [date, time] = reminder.datetime.split('T');
            setFormDate(date);
            setFormTime(time?.substring(0, 5) || '09:00');
            setFormRepeat(reminder.repeatRule);
        } else {
            setEditReminder(null);
            setFormTitle(''); setFormDesc('');
            setFormDate(now.toISOString().split('T')[0]);
            setFormTime('09:00');
            setFormRepeat('none');
        }
        setOpenModal('reminder');
    };

    const handleSubmit = () => {
        if (!formTitle.trim() || !formDate) return;
        const data = {
            userId: state.user.id,
            title: formTitle.trim(),
            description: formDesc,
            datetime: `${formDate}T${formTime}:00`,
            repeatRule: formRepeat,
            linkedType: null as any,
            linkedId: null,
            completed: false,
        };

        if (editReminder) {
            dispatch({ type: 'UPDATE_REMINDER', payload: { id: editReminder.id, data } });
        } else {
            addReminder(data);
        }
        setOpenModal(null);
        setEditReminder(null);
    };

    const repeatLabels: Record<RepeatRule, string> = {
        none: 'Tekrarsız',
        daily: 'Günlük',
        weekly: 'Haftalık',
        monthly: 'Aylık',
    };

    return (
        <div>
            {/* Toolbar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 20 }}>
                <div className="search-bar" style={{ flex: 1, minWidth: 200, maxWidth: 360 }}>
                    <Search size={16} />
                    <input
                        placeholder="Hatırlatma ara..."
                        value={searchQ}
                        onChange={e => setSearchQ(e.target.value)}
                    />
                </div>
                <button
                    className={`btn btn-sm ${showCompleted ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setShowCompleted(!showCompleted)}
                >
                    {showCompleted ? <Bell size={14} /> : <BellOff size={14} />}
                    {showCompleted ? 'Aktifler' : 'Tamamlananlar'}
                </button>
            </div>

            {/* Grouped Reminders */}
            {grouped.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">🔔</div>
                        <div className="empty-state-title">
                            {showCompleted ? 'Tamamlanan hatırlatma yok' : 'Hatırlatma yok'}
                        </div>
                        <div className="empty-state-text">
                            Önemli tarihleri ve etkinlikleri hatırlamak için hatırlatma ekleyin!
                        </div>
                        <button className="btn btn-primary" onClick={() => openForm()}>
                            <Plus size={16} /> Hatırlatma Ekle
                        </button>
                    </div>
                </div>
            ) : (
                grouped.map(group => (
                    <div key={group.label} style={{ marginBottom: 24 }}>
                        <h3 style={{
                            fontSize: '0.9rem', fontWeight: 700, marginBottom: 10,
                            display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)'
                        }}>
                            <span>{group.emoji}</span> {group.label}
                            <span className="kanban-column-count">{group.items.length}</span>
                        </h3>

                        {group.items.map(r => {
                            const isPast = new Date(r.datetime) < now && !r.completed;

                            return (
                                <div
                                    key={r.id}
                                    style={{
                                        display: 'flex', alignItems: 'center', gap: 14,
                                        padding: '14px 18px', borderRadius: 12,
                                        border: `1px solid ${isPast ? '#ef444440' : 'var(--border-color)'}`,
                                        background: isPast ? 'rgba(239, 68, 68, 0.04)' : 'var(--bg-secondary)',
                                        marginBottom: 8, transition: 'all 0.2s ease'
                                    }}
                                >
                                    <button
                                        className={`task-checkbox ${r.completed ? 'checked' : ''}`}
                                        onClick={() => dispatch({ type: 'COMPLETE_REMINDER', payload: r.id })}
                                    >
                                        {r.completed && <Check size={14} />}
                                    </button>

                                    <div style={{
                                        width: 40, height: 40, borderRadius: 10,
                                        background: isPast ? 'rgba(239, 68, 68, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '1rem', flexShrink: 0
                                    }}>
                                        {isPast ? '🚨' : '🔔'}
                                    </div>

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{
                                            fontSize: '0.9rem', fontWeight: 600,
                                            color: r.completed ? 'var(--text-tertiary)' : 'var(--text-primary)',
                                            textDecoration: r.completed ? 'line-through' : 'none'
                                        }}>
                                            {r.title}
                                        </div>
                                        {r.description && (
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)', marginTop: 2 }}>
                                                {r.description}
                                            </div>
                                        )}
                                        <div style={{ display: 'flex', gap: 8, marginTop: 4, alignItems: 'center' }}>
                                            <span style={{ fontSize: '0.75rem', color: isPast ? '#ef4444' : 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                <Clock size={12} /> {formatDateTime(r.datetime)}
                                            </span>
                                            {r.repeatRule !== 'none' && (
                                                <span className="badge badge-purple" style={{ fontSize: '0.65rem' }}>
                                                    <Repeat size={10} /> {repeatLabels[r.repeatRule]}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: 4 }}>
                                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openForm(r)}>
                                            <Edit2 size={14} />
                                        </button>
                                        <button
                                            className="btn btn-ghost btn-icon btn-sm"
                                            onClick={() => dispatch({ type: 'DELETE_REMINDER', payload: r.id })}
                                            style={{ color: '#ef4444' }}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ))
            )}

            {/* Reminder Form Modal */}
            <Modal
                isOpen={openModal === 'reminder'}
                onClose={() => { setOpenModal(null); setEditReminder(null); }}
                title={editReminder ? 'Hatırlatmayı Düzenle' : 'Yeni Hatırlatma'}
                size="sm"
                footer={
                    <>
                        <button className="btn btn-secondary" onClick={() => setOpenModal(null)}>İptal</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>
                            {editReminder ? 'Güncelle' : 'Oluştur'}
                        </button>
                    </>
                }
            >
                <div className="form-group">
                    <label className="form-label">Başlık *</label>
                    <input className="form-input" value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="Hatırlatma başlığı..." autoFocus />
                </div>
                <div className="form-group">
                    <label className="form-label">Açıklama</label>
                    <textarea className="form-textarea" value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Detay..." rows={2} />
                </div>
                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Tarih *</label>
                        <input className="form-input" type="date" value={formDate} onChange={e => setFormDate(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Saat</label>
                        <input className="form-input" type="time" value={formTime} onChange={e => setFormTime(e.target.value)} />
                    </div>
                </div>
                <div className="form-group">
                    <label className="form-label">Tekrarlama</label>
                    <select className="form-select" value={formRepeat} onChange={e => setFormRepeat(e.target.value as RepeatRule)}>
                        <option value="none">Tekrarsız</option>
                        <option value="daily">Günlük</option>
                        <option value="weekly">Haftalık</option>
                        <option value="monthly">Aylık</option>
                    </select>
                </div>
            </Modal>
        </div>
    );
}
