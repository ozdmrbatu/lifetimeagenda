'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
    CheckSquare, TrendingUp, Wallet, Target, Clock,
    AlertTriangle, Calendar, ArrowUpRight, ArrowDownRight, PiggyBank, Plus,
    Activity, BookOpen, Droplet, Moon, Zap
} from 'lucide-react';
import {
    formatCurrency, classifyDeadline, getDeadlineLabel, getDeadlineColor,
    getMonthlyTransactions, generateSmartAlerts, getWeeklyTaskTrend,
    getCategoryExpenses, formatDate, formatDateTime, calculateTaskProgress
} from '@/lib/utils';
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend
} from 'recharts';
import TaskForm from '../tasks/TaskForm';
import TiltedCard from '../ui/TiltedCard';

interface DashboardPageProps {
    onNavigate: (page: string) => void;
}

export default function DashboardPage({ onNavigate }: DashboardPageProps) {
    const { state } = useApp();
    const { tasks, transactions, goals, reminders } = state;
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

    const activeTasks = useMemo(() => tasks.filter(t => !t.archived), [tasks]);
    const today = new Date();

    // Task stats
    const taskStats = useMemo(() => {
        const total = activeTasks.filter(t => !t.parentTaskId).length;
        const completed = activeTasks.filter(t => !t.parentTaskId && t.status === 'done').length;
        const todayTasks = activeTasks.filter(t => {
            if (!t.dueDate) return false;
            return t.dueDate.startsWith(today.toISOString().split('T')[0]);
        });
        const overdue = activeTasks.filter(t => {
            const dc = classifyDeadline(t.dueDate);
            return dc === 'overdue' && t.status !== 'done';
        });
        const thisWeek = activeTasks.filter(t => {
            const dc = classifyDeadline(t.dueDate);
            return (dc === 'today' || dc === 'tomorrow' || dc === 'within3days' || dc === 'within7days') && t.status !== 'done';
        });
        const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

        return { total, completed, todayTasks, overdue, thisWeek, progress };
    }, [activeTasks, today]);

    // Finance stats
    const financeStats = useMemo(() => {
        const monthly = getMonthlyTransactions(transactions, today.getFullYear(), today.getMonth());
        const totalSavings = goals.reduce((sum, g) => sum + g.currentSaved, 0);
        const nearestGoal = goals
            .filter(g => !g.completed)
            .sort((a, b) => {
                const ra = a.targetAmount - a.currentSaved;
                const rb = b.targetAmount - b.currentSaved;
                return ra - rb;
            })[0] || null;

        return { ...monthly, totalSavings, nearestGoal };
    }, [transactions, goals, today]);

    // Smart alerts
    const alerts = useMemo(() =>
        generateSmartAlerts(activeTasks, transactions, goals),
        [activeTasks, transactions, goals]
    );

    // Weekly trend
    const weeklyTrend = useMemo(() => getWeeklyTaskTrend(activeTasks), [activeTasks]);

    // Category expenses
    const categoryExpenses = useMemo(() =>
        getCategoryExpenses(transactions, today.getFullYear(), today.getMonth()),
        [transactions, today]
    );

    // Upcoming reminders
    const upcomingReminders = useMemo(() =>
        reminders
            .filter(r => !r.completed && new Date(r.datetime) >= today)
            .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime())
            .slice(0, 5),
        [reminders, today]
    );

    // Urgent tasks
    const urgentTasks = useMemo(() =>
        activeTasks
            .filter(t => {
                const dc = classifyDeadline(t.dueDate);
                return t.status !== 'done' && (dc === 'overdue' || dc === 'today' || dc === 'tomorrow' || dc === 'within3days');
            })
            .sort((a, b) => {
                const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
                const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
                return da - db;
            })
            .slice(0, 6),
        [activeTasks]
    );

    // Daily Habits (Tasks with repeatRule === 'daily')
    const dailyHabits = useMemo(() =>
        activeTasks.filter(t => t.repeatRule === 'daily').slice(0, 3),
        [activeTasks]
    );

    const getHabitIcon = (title: string) => {
        const t = title.toLowerCase();
        if (t.includes('koşu') || t.includes('run') || t.includes('spor') || t.includes('egzersiz')) return <Activity size={18} />;
        if (t.includes('kitap') || t.includes('oku') || t.includes('read') || t.includes('ders')) return <BookOpen size={18} />;
        if (t.includes('su') || t.includes('water') || t.includes('sağlık')) return <Droplet size={18} />;
        if (t.includes('uyku') || t.includes('sleep')) return <Moon size={18} />;
        return <Zap size={18} />;
    };

    // Financial trend (last 6 months)
    const financialTrend = useMemo(() => {
        const data = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const summary = getMonthlyTransactions(transactions, d.getFullYear(), d.getMonth());
            const monthNames = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
            data.push({
                month: monthNames[d.getMonth()],
                income: summary.income,
                expense: summary.expense,
                net: summary.net
            });
        }
        return data;
    }, [transactions, today]);

    const habitProgress = taskStats.todayTasks.length > 0
        ? Math.round((taskStats.todayTasks.filter(t => t.status === 'done').length / taskStats.todayTasks.length) * 100)
        : 0;

    const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444']; // Refined palette

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Bento Grid Layout */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gridTemplateRows: 'auto auto auto',
                gap: 24,
                width: '100%'
            }}>

                {/* 1. Summary Cards (Top Row) */}
                <TiltedCard
                    containerHeight="100%"
                    containerWidth="100%"
                    rotateAmplitude={8}
                    scaleOnHover={1.02}
                    showTooltip={false}
                    className="card bento-card"
                    style={{ gridColumn: 'span 1', background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', color: 'white' }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                        <div style={{ background: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: 10 }}>
                            <CheckSquare size={20} color="white" />
                        </div>
                        <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>Görevler</span>
                    </div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>
                        %{taskStats.progress}
                    </div>
                    <div style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: 4 }}>
                        {taskStats.completed}/{taskStats.total} tamamlandı
                    </div>
                </TiltedCard>

                <TiltedCard containerHeight="100%" containerWidth="100%" rotateAmplitude={8} scaleOnHover={1.02} showTooltip={false} className="card bento-card" style={{ gridColumn: 'span 1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                        <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: 8, borderRadius: 10 }}>
                            <Wallet size={20} color="#10b981" />
                        </div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Net Durum</span>
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: financeStats.net >= 0 ? '#10b981' : '#ef4444' }}>
                        {formatCurrency(financeStats.net)}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: 4 }}>
                        Bu ay
                    </div>
                </TiltedCard>

                <TiltedCard containerHeight="100%" containerWidth="100%" rotateAmplitude={8} scaleOnHover={1.02} showTooltip={false} className="card bento-card" style={{ gridColumn: 'span 1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                        <div style={{ background: 'rgba(245, 158, 11, 0.1)', padding: 8, borderRadius: 10 }}>
                            <Clock size={20} color="#f59e0b" />
                        </div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Bekleyen</span>
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>
                        {taskStats.todayTasks.filter(t => t.status !== 'done').length}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: 4 }}>
                        Bugün yapılacak
                    </div>
                </TiltedCard>

                <TiltedCard containerHeight="100%" containerWidth="100%" rotateAmplitude={8} scaleOnHover={1.02} showTooltip={false} className="card bento-card" style={{ gridColumn: 'span 1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                        <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: 8, borderRadius: 10 }}>
                            <Target size={20} color="#3b82f6" />
                        </div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Hedefler</span>
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#3b82f6' }}>
                        {goals.filter(g => !g.completed).length}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: 4 }}>
                        Aktif hedef
                    </div>
                </TiltedCard>

                {/* 2. Financial Overview (Large Chart) */}
                <TiltedCard containerHeight="100%" containerWidth="100%" rotateAmplitude={5} scaleOnHover={1.01} showTooltip={false} className="card bento-card" style={{ gridColumn: 'span 2', gridRow: 'span 2', minHeight: 320 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>💰 Finansal Genel Bakış</h3>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Son 6 Ay</div>
                    </div>
                    <ResponsiveContainer width="100%" height={260}>
                        <LineChart data={financialTrend}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-light)" />
                            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} />
                            <Tooltip
                                contentStyle={{ background: 'var(--bg-secondary)', border: 'none', borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                formatter={(value: any) => formatCurrency(Number(value) || 0)}
                            />
                            <Legend />
                            <Line type="monotone" dataKey="income" name="Gelir" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                            <Line type="monotone" dataKey="expense" name="Gider" stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </TiltedCard>

                {/* 3. Daily Habit Tracker (Updated Design) */}
                <TiltedCard containerHeight="100%" containerWidth="100%" rotateAmplitude={5} scaleOnHover={1.01} showTooltip={false} className="card bento-card" style={{ gridColumn: 'span 1', gridRow: 'span 2', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>✨ Günlük Alışkanlıklar</h3>
                        <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => setIsTaskModalOpen(true)}
                            title="Yeni Alışkanlık Ekle"
                        >
                            <Plus size={18} />
                        </button>
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16, justifyContent: 'center' }}>
                        {dailyHabits.length === 0 ? (
                            <div className="empty-state" style={{ opacity: 0.6 }}>
                                <div style={{ fontSize: '1.5rem', marginBottom: 8 }}>🌱</div>
                                <div style={{ fontSize: '0.9rem' }}>Henüz alışkanlık yok</div>
                                <div style={{ fontSize: '0.75rem', marginTop: 4 }}>+ butonu ile 'günlük' tekrarlı görev ekleyin</div>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: 12 }}>
                                {dailyHabits.map((habit, index) => {
                                    // Calculate progress (either explicit field or binary status)
                                    const progress = habit.status === 'done' ? 100 : (habit.progress || 0);

                                    // Assign distinct colors based on index
                                    const colors = [
                                        { main: '#34D399', bg: 'rgba(52, 211, 153, 0.2)' }, // Green
                                        { main: '#FBBF24', bg: 'rgba(251, 191, 36, 0.2)' }, // Amber
                                        { main: '#818CF8', bg: 'rgba(129, 140, 248, 0.2)' }  // Indigo
                                    ];
                                    const color = colors[index % colors.length];

                                    return (
                                        <div key={habit.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                                            <div style={{ position: 'relative', width: 80, height: 80 }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <PieChart>
                                                        <Pie
                                                            data={[{ value: progress }, { value: 100 - progress }]}
                                                            innerRadius={28}
                                                            outerRadius={36}
                                                            startAngle={90}
                                                            endAngle={-270}
                                                            dataKey="value"
                                                            stroke="none"
                                                        >
                                                            <Cell fill={color.main} />
                                                            <Cell fill={color.bg} />
                                                        </Pie>
                                                    </PieChart>
                                                </ResponsiveContainer>
                                                <div style={{
                                                    position: 'absolute', top: '50%', left: '50%',
                                                    transform: 'translate(-50%, -50%)',
                                                    fontSize: '0.9rem', fontWeight: 700,
                                                    color: 'var(--text-primary)'
                                                }}>
                                                    %{progress}
                                                </div>
                                            </div>

                                            <div style={{ textAlign: 'center', maxWidth: '100%' }}>
                                                <div style={{
                                                    fontSize: '0.75rem', fontWeight: 600,
                                                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                                                    maxWidth: 80
                                                }}>
                                                    {habit.title}
                                                </div>
                                                <div style={{
                                                    marginTop: 4, display: 'flex', justifyContent: 'center',
                                                    color: color.main, background: color.bg,
                                                    width: 28, height: 28, borderRadius: '50%',
                                                    alignItems: 'center', margin: '4px auto 0'
                                                }}>
                                                    {getHabitIcon(habit.title)}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </TiltedCard>

                {/* 4. Upcoming Tasks List */}
                <TiltedCard containerHeight="100%" containerWidth="100%" rotateAmplitude={5} scaleOnHover={1.01} showTooltip={false} className="card bento-card" style={{ gridColumn: 'span 1', gridRow: 'span 2', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>📅 Yaklaşanlar</h3>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => onNavigate('tasks')}>→</button>
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto' }}>
                        {urgentTasks.length === 0 ? (
                            <div className="empty-state" style={{ padding: '20px 0' }}>
                                <div style={{ fontSize: '1.5rem', marginBottom: 8 }}>🎉</div>
                                <div style={{ fontSize: '0.9rem', color: 'var(--text-tertiary)' }}>Yapılacak iş yok!</div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {urgentTasks.map(task => {
                                    const dc = classifyDeadline(task.dueDate);
                                    return (
                                        <div key={task.id} style={{
                                            display: 'flex', gap: 10, alignItems: 'center',
                                            padding: '8px', borderRadius: 8,
                                            background: 'var(--bg-tertiary)'
                                        }}>
                                            <div style={{
                                                width: 3, height: 32, borderRadius: 2,
                                                background: getDeadlineColor(dc)
                                            }} />
                                            <div style={{ flex: 1, overflow: 'hidden' }}>
                                                <div style={{ fontSize: '0.85rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {task.title}
                                                </div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                                    {getDeadlineLabel(dc)}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </TiltedCard>
            </div>

            {/* Additional Stats Row */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 24,
                width: '100%'
            }}>
                <TiltedCard containerHeight="100%" containerWidth="100%" rotateAmplitude={5} scaleOnHover={1.01} showTooltip={false} className="card bento-card">
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 16 }}>📊 Haftalık Performans</h3>
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={weeklyTrend}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-light)" />
                            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} />
                            <Tooltip cursor={{ fill: 'var(--bg-tertiary)' }} contentStyle={{ background: 'var(--bg-secondary)', border: 'none', borderRadius: 8 }} />
                            <Bar dataKey="completed" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={20} />
                        </BarChart>
                    </ResponsiveContainer>
                </TiltedCard>

                <TiltedCard containerHeight="100%" containerWidth="100%" rotateAmplitude={5} scaleOnHover={1.01} showTooltip={false} className="card bento-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>🔔 Bildirimler</h3>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Son 5</span>
                    </div>
                    {alerts.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-text">Bildirim yok</div>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {alerts.slice(0, 3).map(alert => (
                                <div key={alert.id} className={`alert-card ${alert.severity}`} style={{ padding: '10px 12px', fontSize: '0.9rem' }}>
                                    <span className="alert-icon">{alert.icon}</span>
                                    <span>{alert.message}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </TiltedCard>
            </div>

            <style jsx>{`
                .bento-card {
                    height: 100%;
                    border: 1px solid var(--border-light);
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
                    transition: transform 0.2s, box-shadow 0.2s;
                    border-radius: 16px;
                    background: var(--bg-secondary);
                    padding: 24px;
                }
                .bento-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
                }
                @media (max-width: 1024px) {
                    .bento-card { grid-column: span 2 !important; }
                }
                @media (max-width: 640px) {
                    .bento-card { grid-column: span 4 !important; }
                }
            `}</style>

            {/* Quick Add Task Modal for Habits */}
            <TaskForm
                isOpen={isTaskModalOpen}
                onClose={() => setIsTaskModalOpen(false)}
                initialDate={new Date().toISOString().split('T')[0]}
            />
        </div >
    );
}
