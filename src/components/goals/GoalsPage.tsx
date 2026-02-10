'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { Goal, TaskPriority, PRIORITY_LABELS } from '@/lib/types';
import {
    formatCurrency, formatDate, estimateMonthsToGoal
} from '@/lib/utils';
import Modal from '@/components/ui/Modal';
import {
    Plus, Target, TrendingUp, ArrowUpRight, ArrowDownRight,
    Edit2, Trash2, PiggyBank, CheckCircle, Clock
} from 'lucide-react';

interface GoalsPageProps {
    openModal: string | null;
    setOpenModal: (m: string | null) => void;
}

export default function GoalsPage({ openModal, setOpenModal }: GoalsPageProps) {
    const { state, addGoal, addSavingsMovement, dispatch } = useApp();
    const { goals, transactions, savingsMovements } = state;

    const [editGoal, setEditGoal] = useState<Goal | null>(null);
    const [savingsGoalId, setSavingsGoalId] = useState<string | null>(null);

    // Form
    const [formName, setFormName] = useState('');
    const [formDesc, setFormDesc] = useState('');
    const [formTarget, setFormTarget] = useState('');
    const [formDate, setFormDate] = useState('');
    const [formMonthly, setFormMonthly] = useState('');
    const [formPriority, setFormPriority] = useState<TaskPriority>('medium');

    // Savings form
    const [savingsAmount, setSavingsAmount] = useState('');
    const [savingsType, setSavingsType] = useState<'add' | 'withdraw'>('add');
    const [savingsNote, setSavingsNote] = useState('');

    const activeGoals = useMemo(() => goals.filter(g => !g.completed), [goals]);
    const completedGoals = useMemo(() => goals.filter(g => g.completed), [goals]);
    const totalSaved = useMemo(() => goals.reduce((sum, g) => sum + g.currentSaved, 0), [goals]);

    const openForm = (goal?: Goal) => {
        if (goal) {
            setEditGoal(goal);
            setFormName(goal.name);
            setFormDesc(goal.description);
            setFormTarget(goal.targetAmount.toString());
            setFormDate(goal.targetDate || '');
            setFormMonthly(goal.monthlyPlanAmount?.toString() || '');
            setFormPriority(goal.priority);
        } else {
            setEditGoal(null);
            setFormName(''); setFormDesc(''); setFormTarget('');
            setFormDate(''); setFormMonthly(''); setFormPriority('medium');
        }
        setOpenModal('goal');
    };

    const handleSubmit = () => {
        if (!formName || !formTarget) return;
        const data = {
            userId: state.user.id,
            name: formName,
            description: formDesc,
            targetAmount: parseFloat(formTarget),
            currentSaved: editGoal?.currentSaved || 0,
            targetDate: formDate || null,
            monthlyPlanAmount: formMonthly ? parseFloat(formMonthly) : null,
            priority: formPriority,
            completed: editGoal?.completed || false,
        };

        if (editGoal) {
            dispatch({ type: 'UPDATE_GOAL', payload: { id: editGoal.id, data } });
        } else {
            addGoal(data);
        }
        setOpenModal(null);
    };

    const handleSavings = () => {
        if (!savingsGoalId || !savingsAmount) return;
        addSavingsMovement({
            goalId: savingsGoalId,
            amount: parseFloat(savingsAmount),
            type: savingsType,
            note: savingsNote,
            date: new Date().toISOString().split('T')[0],
        });
        setSavingsGoalId(null);
        setSavingsAmount('');
        setSavingsNote('');
        setOpenModal(null);
    };

    return (
        <div>
            {/* Summary */}
            <div className="summary-grid">
                <div className="summary-card purple">
                    <div className="card-icon"><Target size={22} /></div>
                    <div className="card-label">Aktif Hedefler</div>
                    <div className="card-value">{activeGoals.length}</div>
                </div>
                <div className="summary-card green">
                    <div className="card-icon"><PiggyBank size={22} /></div>
                    <div className="card-label">Toplam Birikim</div>
                    <div className="card-value">{formatCurrency(totalSaved)}</div>
                </div>
                <div className="summary-card blue">
                    <div className="card-icon"><CheckCircle size={22} /></div>
                    <div className="card-label">Tamamlanan</div>
                    <div className="card-value">{completedGoals.length}</div>
                </div>
            </div>

            {/* Active Goals */}
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>🎯 Aktif Hedefler</h3>

            {activeGoals.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">🎯</div>
                        <div className="empty-state-title">Henüz hedef yok</div>
                        <div className="empty-state-text">Finansal hedeflerinizi ekleyerek tasarruflarınızı takip edin!</div>
                        <button className="btn btn-primary" onClick={() => openForm()}>
                            <Plus size={16} /> Hedef Ekle
                        </button>
                    </div>
                </div>
            ) : (
                <div className="grid-2" style={{ marginBottom: 32 }}>
                    {activeGoals.map(goal => {
                        const progress = Math.round((goal.currentSaved / goal.targetAmount) * 100);
                        const remaining = goal.targetAmount - goal.currentSaved;
                        const estimatedMonths = estimateMonthsToGoal(goal, transactions);
                        const goalMovements = savingsMovements
                            .filter(m => m.goalId === goal.id)
                            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

                        return (
                            <div key={goal.id} className="goal-card">
                                <div className="goal-header">
                                    <div>
                                        <div className="goal-name">{goal.name}</div>
                                        {goal.description && (
                                            <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', marginTop: 4 }}>
                                                {goal.description}
                                            </p>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <span className={`badge badge-${goal.priority === 'high' ? 'red' : goal.priority === 'medium' ? 'orange' : 'green'}`}>
                                            {PRIORITY_LABELS[goal.priority]}
                                        </span>
                                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openForm(goal)}>
                                            <Edit2 size={14} />
                                        </button>
                                        <button
                                            className="btn btn-ghost btn-icon btn-sm"
                                            onClick={() => dispatch({ type: 'DELETE_GOAL', payload: goal.id })}
                                            style={{ color: '#ef4444' }}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>

                                <div className="goal-amounts">
                                    <span className="goal-current">{formatCurrency(goal.currentSaved)}</span>
                                    <span className="goal-target">/ {formatCurrency(goal.targetAmount)}</span>
                                </div>

                                <div className="goal-progress">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                        <span style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>İlerleme</span>
                                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-primary)' }}>%{progress}</span>
                                    </div>
                                    <div className="progress-bar" style={{ height: 8 }}>
                                        <div
                                            className={`progress-bar-fill ${progress >= 80 ? 'green' : progress >= 40 ? '' : 'orange'}`}
                                            style={{ width: `${Math.min(progress, 100)}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="goal-estimate">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                        <Clock size={14} />
                                        <span style={{ fontWeight: 600 }}>Kalan: {formatCurrency(remaining)}</span>
                                    </div>
                                    {estimatedMonths !== null ? (
                                        <span>Bu hızla yaklaşık <strong>{estimatedMonths} ay</strong>da hedefe ulaşılır.</span>
                                    ) : (
                                        <span style={{ color: '#f59e0b' }}>⚠️ Tasarruf oranınızı artırmalısınız!</span>
                                    )}
                                    {goal.targetDate && (
                                        <div style={{ marginTop: 4, fontSize: '0.78rem' }}>
                                            📅 Hedef tarihi: <strong>{formatDate(goal.targetDate)}</strong>
                                        </div>
                                    )}
                                </div>

                                <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                                    <button
                                        className="btn btn-primary btn-sm"
                                        style={{ flex: 1 }}
                                        onClick={() => { setSavingsGoalId(goal.id); setSavingsType('add'); setOpenModal('savings'); }}
                                    >
                                        <Plus size={14} /> Para Ekle
                                    </button>
                                    <button
                                        className="btn btn-secondary btn-sm"
                                        style={{ flex: 1 }}
                                        onClick={() => { setSavingsGoalId(goal.id); setSavingsType('withdraw'); setOpenModal('savings'); }}
                                    >
                                        <ArrowDownRight size={14} /> Çek
                                    </button>
                                    {progress >= 100 && (
                                        <button
                                            className="btn btn-success btn-sm"
                                            onClick={() => dispatch({ type: 'UPDATE_GOAL', payload: { id: goal.id, data: { completed: true } } })}
                                        >
                                            <CheckCircle size={14} /> Tamamla
                                        </button>
                                    )}
                                </div>

                                {/* Recent movements */}
                                {goalMovements.length > 0 && (
                                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-color)' }}>
                                        <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: 6, color: 'var(--text-secondary)' }}>
                                            Son Hareketler
                                        </div>
                                        {goalMovements.slice(0, 3).map(m => (
                                            <div key={m.id} style={{
                                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                padding: '4px 0', fontSize: '0.78rem'
                                            }}>
                                                <span style={{ color: 'var(--text-tertiary)' }}>
                                                    {formatDate(m.date, 'dd MMM')} {m.note && `- ${m.note}`}
                                                </span>
                                                <span style={{
                                                    fontWeight: 600,
                                                    color: m.type === 'add' ? '#10b981' : '#ef4444'
                                                }}>
                                                    {m.type === 'add' ? '+' : '-'}{formatCurrency(m.amount)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Completed Goals */}
            {completedGoals.length > 0 && (
                <>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>✅ Tamamlanan Hedefler</h3>
                    <div className="grid-2">
                        {completedGoals.map(goal => (
                            <div key={goal.id} className="goal-card" style={{ opacity: 0.7 }}>
                                <div className="goal-header">
                                    <div className="goal-name" style={{ textDecoration: 'line-through' }}>{goal.name}</div>
                                    <span className="badge badge-green">✅ Tamamlandı</span>
                                </div>
                                <div className="goal-amounts">
                                    <span className="goal-current">{formatCurrency(goal.currentSaved)}</span>
                                    <span className="goal-target">/ {formatCurrency(goal.targetAmount)}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {/* Goal Form Modal */}
            <Modal
                isOpen={openModal === 'goal'}
                onClose={() => { setOpenModal(null); setEditGoal(null); }}
                title={editGoal ? 'Hedefi Düzenle' : 'Yeni Hedef'}
                footer={
                    <>
                        <button className="btn btn-secondary" onClick={() => setOpenModal(null)}>İptal</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>
                            {editGoal ? 'Güncelle' : 'Oluştur'}
                        </button>
                    </>
                }
            >
                <div className="form-group">
                    <label className="form-label">Hedef Adı *</label>
                    <input className="form-input" value={formName} onChange={e => setFormName(e.target.value)} placeholder="Ör: Yeni Laptop" />
                </div>
                <div className="form-group">
                    <label className="form-label">Açıklama</label>
                    <textarea className="form-textarea" value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Hedef detayı..." rows={2} />
                </div>
                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Hedef Tutarı *</label>
                        <input className="form-input" type="number" min="0" value={formTarget} onChange={e => setFormTarget(e.target.value)} placeholder="0.00" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Aylık Birikim Planı</label>
                        <input className="form-input" type="number" min="0" value={formMonthly} onChange={e => setFormMonthly(e.target.value)} placeholder="Opsiyonel" />
                    </div>
                </div>
                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Hedef Tarihi (Opsiyonel)</label>
                        <input className="form-input" type="date" value={formDate} onChange={e => setFormDate(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Öncelik</label>
                        <select className="form-select" value={formPriority} onChange={e => setFormPriority(e.target.value as TaskPriority)}>
                            {Object.entries(PRIORITY_LABELS).map(([k, l]) => (
                                <option key={k} value={k}>{l}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </Modal>

            {/* Savings Movement Modal */}
            <Modal
                isOpen={openModal === 'savings'}
                onClose={() => { setOpenModal(null); setSavingsGoalId(null); }}
                title={savingsType === 'add' ? 'Hedefe Para Ekle' : 'Hedefe\'den Para Çek'}
                size="sm"
                footer={
                    <>
                        <button className="btn btn-secondary" onClick={() => setOpenModal(null)}>İptal</button>
                        <button className={`btn ${savingsType === 'add' ? 'btn-success' : 'btn-danger'}`} onClick={handleSavings}>
                            {savingsType === 'add' ? 'Ekle' : 'Çek'}
                        </button>
                    </>
                }
            >
                <div className="form-group">
                    <label className="form-label">Tutar *</label>
                    <input
                        className="form-input"
                        type="number"
                        min="0"
                        value={savingsAmount}
                        onChange={e => setSavingsAmount(e.target.value)}
                        placeholder="0.00"
                        autoFocus
                    />
                </div>
                <div className="form-group">
                    <label className="form-label">Not</label>
                    <input
                        className="form-input"
                        value={savingsNote}
                        onChange={e => setSavingsNote(e.target.value)}
                        placeholder="Açıklama..."
                    />
                </div>
            </Modal>
        </div>
    );
}
