'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { classifyDeadline, getDeadlineColor, formatDate } from '@/lib/utils';
import { STATUS_COLORS, PRIORITY_COLORS, STATUS_LABELS } from '@/lib/types';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import TaskForm from '@/components/tasks/TaskForm';

interface CalendarPageProps {
    openModal: string | null;
    setOpenModal: (m: string | null) => void;
}

export default function CalendarPage({ openModal, setOpenModal }: CalendarPageProps) {
    const { state } = useApp();
    const { tasks, reminders, projects } = state;

    const today = new Date();
    const [calMonth, setCalMonth] = useState(today.getMonth());
    const [calYear, setCalYear] = useState(today.getFullYear());
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [editTask, setEditTask] = useState<any>(null);

    const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
        'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    const dayNames = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const adjustedFirstDay = firstDay === 0 ? 6 : firstDay - 1;

    const prevMonthDays = new Date(calYear, calMonth, 0).getDate();

    const activeTasks = useMemo(() => tasks.filter(t => !t.archived), [tasks]);
    const activeReminders = useMemo(() => reminders.filter(r => !r.completed), [reminders]);

    const getProjectColor = (projectId: string) =>
        projects.find(p => p.id === projectId)?.color || '#6366f1';

    // Build calendar cells
    const cells = useMemo(() => {
        const result: {
            day: number;
            dateStr: string;
            isToday: boolean;
            isCurrentMonth: boolean;
            tasks: typeof activeTasks;
            reminders: typeof activeReminders;
        }[] = [];

        const todayStr = today.toISOString().split('T')[0];

        // Previous month
        for (let i = adjustedFirstDay - 1; i >= 0; i--) {
            const d = prevMonthDays - i;
            const m = calMonth === 0 ? 11 : calMonth - 1;
            const y = calMonth === 0 ? calYear - 1 : calYear;
            const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            result.push({
                day: d, dateStr, isToday: false, isCurrentMonth: false,
                tasks: activeTasks.filter(t => t.dueDate?.startsWith(dateStr)),
                reminders: activeReminders.filter(r => r.datetime.startsWith(dateStr)),
            });
        }

        // Current month
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            result.push({
                day: d, dateStr, isToday: dateStr === todayStr, isCurrentMonth: true,
                tasks: activeTasks.filter(t => t.dueDate?.startsWith(dateStr)),
                reminders: activeReminders.filter(r => r.datetime.startsWith(dateStr)),
            });
        }

        // Next month fill
        const remaining = 42 - result.length;
        for (let d = 1; d <= remaining; d++) {
            const m = calMonth === 11 ? 0 : calMonth + 1;
            const y = calMonth === 11 ? calYear + 1 : calYear;
            const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            result.push({
                day: d, dateStr, isToday: false, isCurrentMonth: false,
                tasks: activeTasks.filter(t => t.dueDate?.startsWith(dateStr)),
                reminders: activeReminders.filter(r => r.datetime.startsWith(dateStr)),
            });
        }

        return result;
    }, [calYear, calMonth, activeTasks, activeReminders, adjustedFirstDay, daysInMonth, prevMonthDays, today]);

    const selectedDayData = useMemo(() => {
        if (!selectedDate) return null;
        const cell = cells.find(c => c.dateStr === selectedDate);
        return cell || null;
    }, [selectedDate, cells]);

    const prevMonth = () => {
        if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); }
        else setCalMonth(calMonth - 1);
    };

    const nextMonth = () => {
        if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); }
        else setCalMonth(calMonth + 1);
    };

    const goToday = () => {
        setCalMonth(today.getMonth());
        setCalYear(today.getFullYear());
    };

    return (
        <div>
            {/* Calendar Header */}
            <div className="card" style={{ marginBottom: 16 }}>
                <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    marginBottom: 20, flexWrap: 'wrap', gap: 10
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button className="btn btn-ghost btn-icon" onClick={prevMonth}>
                            <ChevronLeft size={18} />
                        </button>
                        <h2 style={{ fontSize: '1.2rem', fontWeight: 700, minWidth: 180, textAlign: 'center' }}>
                            {monthNames[calMonth]} {calYear}
                        </h2>
                        <button className="btn btn-ghost btn-icon" onClick={nextMonth}>
                            <ChevronRight size={18} />
                        </button>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={goToday}>
                        Bugün
                    </button>
                </div>

                {/* Calendar Grid */}
                <div className="calendar-grid">
                    {dayNames.map(d => (
                        <div key={d} className="calendar-header-cell">{d}</div>
                    ))}
                    {cells.map((cell, i) => (
                        <div
                            key={i}
                            className={`calendar-cell ${cell.isToday ? 'today' : ''} ${!cell.isCurrentMonth ? 'other-month' : ''}`}
                            onClick={() => setSelectedDate(cell.dateStr)}
                            style={{
                                cursor: 'pointer',
                                outline: selectedDate === cell.dateStr ? '2px solid var(--accent-primary)' : 'none',
                            }}
                        >
                            <div className={`calendar-day-num ${cell.isToday ? 'today' : ''}`}>
                                {cell.day}
                            </div>
                            {cell.tasks.slice(0, 2).map(task => (
                                <div
                                    key={task.id}
                                    className="calendar-task-dot"
                                    style={{
                                        background: task.status === 'done'
                                            ? 'rgba(16, 185, 129, 0.15)'
                                            : `${getProjectColor(task.projectId)}18`,
                                        color: task.status === 'done' ? '#10b981' : getProjectColor(task.projectId),
                                        borderLeft: `2px solid ${task.status === 'done' ? '#10b981' : getProjectColor(task.projectId)}`
                                    }}
                                >
                                    {task.title}
                                </div>
                            ))}
                            {cell.reminders.slice(0, 1).map(r => (
                                <div
                                    key={r.id}
                                    className="calendar-task-dot"
                                    style={{
                                        background: 'rgba(245, 158, 11, 0.12)',
                                        color: '#f59e0b',
                                        borderLeft: '2px solid #f59e0b'
                                    }}
                                >
                                    🔔 {r.title}
                                </div>
                            ))}
                            {(cell.tasks.length + cell.reminders.length) > 3 && (
                                <div style={{
                                    fontSize: '0.6rem', color: 'var(--text-tertiary)', paddingLeft: 6, marginTop: 1
                                }}>
                                    +{cell.tasks.length + cell.reminders.length - 3} daha
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Selected Day Detail */}
            {selectedDayData && (
                <div className="card">
                    <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        marginBottom: 16
                    }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>
                            📅 {formatDate(selectedDate, 'dd MMMM yyyy, EEEE')}
                        </h3>
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={() => setOpenModal('task')}
                        >
                            <Plus size={14} /> Görev Ekle
                        </button>
                    </div>

                    {selectedDayData.tasks.length === 0 && selectedDayData.reminders.length === 0 ? (
                        <div className="empty-state" style={{ padding: '30px 20px' }}>
                            <div className="empty-state-icon">📋</div>
                            <div className="empty-state-text">Bu gün için planlanmış bir şey yok</div>
                        </div>
                    ) : (
                        <div>
                            {selectedDayData.tasks.map(task => {
                                const dc = classifyDeadline(task.dueDate);
                                return (
                                    <div
                                        key={task.id}
                                        className="task-list-item"
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => { setEditTask(task); setOpenModal('task'); }}
                                    >
                                        <div style={{
                                            width: 4, height: 36, borderRadius: 2,
                                            background: getProjectColor(task.projectId), flexShrink: 0
                                        }} />
                                        <div className="task-list-info">
                                            <div className={`task-list-title ${task.status === 'done' ? 'done' : ''}`}>
                                                {task.title}
                                            </div>
                                            <div className="task-list-meta">
                                                <span className={`badge badge-${task.status === 'done' ? 'green' :
                                                        task.status === 'in-progress' ? 'orange' :
                                                            task.status === 'waiting' ? 'purple' : 'blue'
                                                    }`}>
                                                    {STATUS_LABELS[task.status]}
                                                </span>
                                                {task.estimatedHours && (
                                                    <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>
                                                        ⏱ {task.estimatedHours}s
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}

                            {selectedDayData.reminders.map(r => (
                                <div key={r.id} style={{
                                    display: 'flex', alignItems: 'center', gap: 12,
                                    padding: '12px 16px', borderRadius: 12,
                                    border: '1px solid var(--border-color)',
                                    background: 'var(--bg-secondary)', marginBottom: 6
                                }}>
                                    <span style={{ fontSize: '1.1rem' }}>🔔</span>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                            {r.title}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                            {r.datetime.split('T')[1]?.substring(0, 5) || ''}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Task Form */}
            <TaskForm
                isOpen={openModal === 'task'}
                onClose={() => { setOpenModal(null); setEditTask(null); }}
                editTask={editTask}
            />
        </div>
    );
}
