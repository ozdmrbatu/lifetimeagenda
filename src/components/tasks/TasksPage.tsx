'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { Task, TaskStatus, ViewMode, TaskFilter, STATUS_LABELS, PRIORITY_LABELS, STATUS_COLORS, PRIORITY_COLORS } from '@/lib/types';
import {
    classifyDeadline, getDeadlineLabel, getDeadlineColor,
    formatDate, calculateTaskProgress, getTaskChildren, getRootTasks, cn
} from '@/lib/utils';
import TaskForm from './TaskForm';
import {
    Search, Filter, ChevronRight, ChevronDown, Plus, MoreHorizontal,
    Edit2, Trash2, Archive, RotateCcw, Check, Clock, GripVertical,
    LayoutGrid, List, GitBranch, Calendar as CalendarIcon
} from 'lucide-react';

interface TasksPageProps {
    openModal: string | null;
    setOpenModal: (m: string | null) => void;
}

export default function TasksPage({ openModal, setOpenModal }: TasksPageProps) {
    const { state, updateTask, deleteTask, dispatch } = useApp();
    const { tasks, projects } = state;

    const [viewMode, setViewMode] = useState<ViewMode>('kanban');
    const [filter, setFilter] = useState<TaskFilter>({
        status: 'all', priority: 'all', projectId: 'all', tag: 'all', search: '', deadlineClass: 'all'
    });
    const [editTask, setEditTask] = useState<Task | null>(null);
    const [parentId, setParentId] = useState<string | null>(null);
    const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
    const [showArchived, setShowArchived] = useState(false);
    const [contextMenu, setContextMenu] = useState<{ taskId: string; x: number; y: number } | null>(null);

    const activeTasks = useMemo(() => {
        let filtered = tasks.filter(t => t.archived === showArchived);

        if (filter.search) {
            const q = filter.search.toLowerCase();
            filtered = filtered.filter(t => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q));
        }
        if (filter.status !== 'all') filtered = filtered.filter(t => t.status === filter.status);
        if (filter.priority !== 'all') filtered = filtered.filter(t => t.priority === filter.priority);
        if (filter.projectId !== 'all') filtered = filtered.filter(t => t.projectId === filter.projectId);
        if (filter.tag !== 'all') filtered = filtered.filter(t => t.tags.includes(filter.tag));
        if (filter.deadlineClass !== 'all') {
            filtered = filtered.filter(t => classifyDeadline(t.dueDate) === filter.deadlineClass);
        }

        return filtered;
    }, [tasks, filter, showArchived]);

    const rootTasks = useMemo(() =>
        activeTasks.filter(t => !t.parentTaskId).sort((a, b) => a.orderIndex - b.orderIndex),
        [activeTasks]
    );

    const toggleExpand = (id: string) => {
        setExpandedTasks(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleStatusChange = (task: Task, newStatus: TaskStatus) => {
        updateTask(task.id, {
            status: newStatus,
            progress: newStatus === 'done' ? 100 : task.progress
        });
    };

    const getProjectColor = (projectId: string) => {
        return projects.find(p => p.id === projectId)?.color || '#6366f1';
    };

    const getProjectName = (projectId: string) => {
        return projects.find(p => p.id === projectId)?.name || '';
    };

    // ---- KANBAN VIEW ----
    const KanbanView = () => {
        const statuses: TaskStatus[] = ['todo', 'in-progress', 'waiting', 'done'];

        const handleDragStart = (e: React.DragEvent, taskId: string) => {
            e.dataTransfer.setData('taskId', taskId);
        };

        const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
            e.preventDefault();
            const taskId = e.dataTransfer.getData('taskId');
            if (taskId) {
                handleStatusChange(tasks.find(t => t.id === taskId)!, status);
            }
        };

        return (
            <div className="kanban-board">
                {statuses.map(status => {
                    const columnTasks = rootTasks.filter(t => t.status === status);
                    return (
                        <div
                            key={status}
                            className="kanban-column"
                            onDragOver={e => e.preventDefault()}
                            onDrop={e => handleDrop(e, status)}
                        >
                            <div className="kanban-column-header">
                                <div className="kanban-column-title">
                                    <span style={{
                                        width: 8, height: 8, borderRadius: '50%',
                                        background: STATUS_COLORS[status], display: 'inline-block'
                                    }} />
                                    {STATUS_LABELS[status]}
                                </div>
                                <span className="kanban-column-count">{columnTasks.length}</span>
                            </div>
                            <div className="kanban-cards">
                                {columnTasks.map(task => {
                                    const dc = classifyDeadline(task.dueDate);
                                    const progress = calculateTaskProgress(task, tasks);
                                    const children = getTaskChildren(task.id, tasks);

                                    return (
                                        <div
                                            key={task.id}
                                            className="kanban-card"
                                            draggable
                                            onDragStart={e => handleDragStart(e, task.id)}
                                            onClick={() => { setEditTask(task); setOpenModal('task'); }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                                <span style={{
                                                    width: 10, height: 10, borderRadius: 3,
                                                    background: getProjectColor(task.projectId), flexShrink: 0
                                                }} />
                                                <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                                                    {getProjectName(task.projectId)}
                                                </span>
                                            </div>
                                            <div className="kanban-card-title">{task.title}</div>
                                            <div className="kanban-card-meta">
                                                <span className={`badge badge-${task.priority === 'high' ? 'red' : task.priority === 'medium' ? 'orange' : 'green'}`}>
                                                    {PRIORITY_LABELS[task.priority]}
                                                </span>
                                                {dc !== 'none' && (
                                                    <span style={{ fontSize: '0.7rem', color: getDeadlineColor(dc) }}>
                                                        {getDeadlineLabel(dc)}
                                                    </span>
                                                )}
                                                {children.length > 0 && (
                                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                                                        📋 {children.length}
                                                    </span>
                                                )}
                                            </div>
                                            {progress > 0 && (
                                                <div style={{ marginTop: 8 }}>
                                                    <div className="progress-bar">
                                                        <div
                                                            className={`progress-bar-fill ${progress === 100 ? 'green' : ''}`}
                                                            style={{ width: `${progress}%` }}
                                                        />
                                                    </div>
                                                    <span style={{ fontSize: '0.68rem', color: 'var(--text-tertiary)', marginTop: 2, display: 'block' }}>
                                                        %{progress}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                                <button
                                    className="btn btn-ghost btn-sm"
                                    style={{ width: '100%', justifyContent: 'center', marginTop: 4, opacity: 0.6 }}
                                    onClick={() => {
                                        setParentId(null);
                                        setEditTask(null);
                                        setOpenModal('task');
                                    }}
                                >
                                    <Plus size={14} /> Ekle
                                </button>
                            </div>
                            {status === 'done' && columnTasks.length === 0 && (
                                <div className="empty-column-state" style={{
                                    marginTop: 30,
                                    padding: '20px',
                                    textAlign: 'center',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: 16
                                }}>
                                    <style jsx>{`
                                        @keyframes float {
                                            0% { transform: translateY(0px) rotate(0deg); }
                                            50% { transform: translateY(-8px) rotate(2deg); }
                                            100% { transform: translateY(0px) rotate(0deg); }
                                        }
                                        .clay-container {
                                            animation: float 4s ease-in-out infinite;
                                        }
                                        .clay-circle {
                                            background: var(--bg-secondary);
                                            box-shadow: 
                                                8px 8px 16px rgba(0,0,0,0.1), 
                                                -8px -8px 16px rgba(255,255,255,0.05);
                                            border-radius: 50%;
                                        }
                                        /* Dark mode specific shadow tweaks could be handled via global css variables if needed, 
                                           but opacity based shadows work decently on both. */
                                    `}</style>

                                    <div className="clay-container" style={{ position: 'relative', width: 80, height: 80 }}>
                                        {/* Abstract Shapes/Confetti */}
                                        <div style={{ position: 'absolute', top: 0, right: 10, width: 10, height: 10, borderRadius: '50%', background: '#C084FC', opacity: 0.8 }} />
                                        <div style={{ position: 'absolute', bottom: 10, left: 0, width: 8, height: 8, borderRadius: '50%', background: '#34D399', opacity: 0.8 }} />
                                        <div style={{ position: 'absolute', top: 20, left: -10, width: 6, height: 6, transform: 'rotate(45deg)', background: '#60A5FA', opacity: 0.8 }} />

                                        {/* Main Icon Circle */}
                                        <div className="clay-circle" style={{
                                            width: '100%', height: '100%',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            border: '1px solid var(--border-color)'
                                        }}>
                                            <div style={{
                                                width: 44, height: 44, borderRadius: '50%',
                                                background: 'linear-gradient(135deg, #34D399 0%, #10B981 100%)',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                                                color: 'white'
                                            }}>
                                                <Check size={24} strokeWidth={3} />
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                                        <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                            Harika Başlangıç!
                                        </h4>
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', maxWidth: 180, lineHeight: 1.4 }}>
                                            Tamamlanan görevler burada kutlanacak.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };

    // ---- LIST VIEW ----
    const ListItemView = ({ task, depth = 0 }: { task: Task; depth?: number }) => {
        const children = getTaskChildren(task.id, activeTasks);
        const isExpanded = expandedTasks.has(task.id);
        const dc = classifyDeadline(task.dueDate);
        const progress = calculateTaskProgress(task, tasks);

        return (
            <>
                <div
                    className="task-list-item"
                    style={{ marginLeft: depth * 24 }}
                >
                    {children.length > 0 ? (
                        <button className="tree-toggle" onClick={() => toggleExpand(task.id)}>
                            <ChevronRight size={14} style={{ transform: isExpanded ? 'rotate(90deg)' : 'none', transition: '0.15s' }} />
                        </button>
                    ) : (
                        <div style={{ width: 24 }} />
                    )}

                    <button
                        className={`task-checkbox ${task.status === 'done' ? 'checked' : ''}`}
                        onClick={() => handleStatusChange(task, task.status === 'done' ? 'todo' : 'done')}
                    >
                        {task.status === 'done' && <Check size={14} />}
                    </button>

                    <div className="task-list-info" onClick={() => { setEditTask(task); setOpenModal('task'); }}>
                        <div className={`task-list-title ${task.status === 'done' ? 'done' : ''}`}>
                            {task.title}
                        </div>
                        <div className="task-list-meta">
                            <span style={{
                                width: 8, height: 8, borderRadius: 3,
                                background: getProjectColor(task.projectId), display: 'inline-block'
                            }} />
                            <span className={`badge badge-${task.priority === 'high' ? 'red' : task.priority === 'medium' ? 'orange' : 'green'}`}>
                                {PRIORITY_LABELS[task.priority]}
                            </span>
                            {dc !== 'none' && dc !== 'later' && (
                                <span style={{ fontSize: '0.7rem', color: getDeadlineColor(dc) }}>
                                    {formatDate(task.dueDate, 'dd MMM')}
                                </span>
                            )}
                            {children.length > 0 && (
                                <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                                    ({children.filter(c => c.status === 'done').length}/{children.length})
                                </span>
                            )}
                        </div>
                    </div>

                    {progress > 0 && (
                        <div style={{ width: 60 }}>
                            <div className="progress-bar">
                                <div className={`progress-bar-fill ${progress === 100 ? 'green' : ''}`} style={{ width: `${progress}%` }} />
                            </div>
                        </div>
                    )}

                    <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => { setParentId(task.id); setEditTask(null); setOpenModal('task'); }}
                        title="Alt görev ekle"
                    >
                        <Plus size={14} />
                    </button>

                    <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => {
                            if (showArchived) {
                                dispatch({ type: 'RESTORE_TASK', payload: task.id });
                            } else {
                                dispatch({ type: 'ARCHIVE_TASK', payload: task.id });
                            }
                        }}
                        title={showArchived ? 'Geri yükle' : 'Arşivle'}
                    >
                        {showArchived ? <RotateCcw size={14} /> : <Archive size={14} />}
                    </button>
                </div>

                {isExpanded && children.map(child => (
                    <ListItemView key={child.id} task={child} depth={depth + 1} />
                ))}
            </>
        );
    };

    const ListView = () => (
        <div>
            {rootTasks.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📋</div>
                    <div className="empty-state-title">Henüz görev yok</div>
                    <div className="empty-state-text">Yeni bir görev ekleyerek başlayın!</div>
                    <button className="btn btn-primary" onClick={() => { setEditTask(null); setParentId(null); setOpenModal('task'); }}>
                        <Plus size={16} /> Görev Ekle
                    </button>
                </div>
            ) : (
                rootTasks.map(task => <ListItemView key={task.id} task={task} />)
            )}
        </div>
    );

    // ---- TREE VIEW ----
    const TreeNodeView = ({ task, depth = 0 }: { task: Task; depth?: number }) => {
        const children = getTaskChildren(task.id, activeTasks);
        const isExpanded = expandedTasks.has(task.id);
        const progress = calculateTaskProgress(task, tasks);
        const dc = classifyDeadline(task.dueDate);

        return (
            <div className="tree-node">
                <div className="tree-node-content">
                    {children.length > 0 ? (
                        <button
                            className={`tree-toggle ${isExpanded ? 'expanded' : ''}`}
                            onClick={() => toggleExpand(task.id)}
                        >
                            <ChevronRight size={14} />
                        </button>
                    ) : (
                        <div style={{ width: 24 }} />
                    )}

                    <button
                        className={`task-checkbox ${task.status === 'done' ? 'checked' : ''}`}
                        onClick={() => handleStatusChange(task, task.status === 'done' ? 'todo' : 'done')}
                        style={{ width: 20, height: 20 }}
                    >
                        {task.status === 'done' && <Check size={12} />}
                    </button>

                    <span
                        className={`tree-node-title ${task.status === 'done' ? 'done' : ''}`}
                        onClick={() => { setEditTask(task); setOpenModal('task'); }}
                    >
                        {task.title}
                    </span>

                    <span className={`badge badge-${task.priority === 'high' ? 'red' : task.priority === 'medium' ? 'orange' : 'green'}`}
                        style={{ fontSize: '0.65rem', padding: '1px 6px' }}
                    >
                        {PRIORITY_LABELS[task.priority]}
                    </span>

                    {dc !== 'none' && dc !== 'later' && (
                        <span style={{ fontSize: '0.68rem', color: getDeadlineColor(dc), whiteSpace: 'nowrap' }}>
                            {formatDate(task.dueDate, 'dd/MM')}
                        </span>
                    )}

                    {progress > 0 && (
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                            %{progress}
                        </span>
                    )}

                    <button
                        className="btn btn-ghost btn-icon"
                        style={{ width: 24, height: 24, opacity: 0.5 }}
                        onClick={(e) => {
                            e.stopPropagation();
                            setParentId(task.id);
                            setEditTask(null);
                            setOpenModal('task');
                        }}
                        title="Alt görev ekle"
                    >
                        <Plus size={12} />
                    </button>
                </div>

                {isExpanded && children.length > 0 && (
                    <div className="tree-children">
                        {children.map(child => (
                            <TreeNodeView key={child.id} task={child} depth={depth + 1} />
                        ))}
                    </div>
                )}
            </div>
        );
    };

    const TreeView = () => (
        <div className="card" style={{ padding: 16 }}>
            {rootTasks.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">🌳</div>
                    <div className="empty-state-title">Görev ağacı boş</div>
                    <div className="empty-state-text">Görev ekleyerek hiyerarşinizi oluşturun!</div>
                </div>
            ) : (
                rootTasks.map(task => <TreeNodeView key={task.id} task={task} />)
            )}
        </div>
    );

    // ---- CALENDAR VIEW ----
    const CalendarView = () => {
        const [calMonth, setCalMonth] = useState(new Date().getMonth());
        const [calYear, setCalYear] = useState(new Date().getFullYear());

        const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
        const firstDay = new Date(calYear, calMonth, 1).getDay();
        const adjustedFirstDay = firstDay === 0 ? 6 : firstDay - 1; // Monday start

        const dayNames = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
        const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

        const cells = [];
        // Previous month empty
        for (let i = 0; i < adjustedFirstDay; i++) {
            cells.push({ day: 0, tasks: [], isToday: false, otherMonth: true });
        }
        // Current month
        const todayStr = new Date().toISOString().split('T')[0];
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const dayTasks = activeTasks.filter(t => t.dueDate && t.dueDate.startsWith(dateStr));
            cells.push({ day: d, tasks: dayTasks, isToday: dateStr === todayStr, otherMonth: false });
        }

        const prevMonth = () => {
            if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); }
            else setCalMonth(calMonth - 1);
        };
        const nextMonth = () => {
            if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); }
            else setCalMonth(calMonth + 1);
        };

        return (
            <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <button className="btn btn-ghost btn-sm" onClick={prevMonth}>← Önceki</button>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{monthNames[calMonth]} {calYear}</h3>
                    <button className="btn btn-ghost btn-sm" onClick={nextMonth}>Sonraki →</button>
                </div>
                <div className="calendar-grid">
                    {dayNames.map(d => (
                        <div key={d} className="calendar-header-cell">{d}</div>
                    ))}
                    {cells.map((cell, i) => (
                        <div
                            key={i}
                            className={`calendar-cell ${cell.isToday ? 'today' : ''} ${cell.otherMonth ? 'other-month' : ''}`}
                        >
                            {cell.day > 0 && (
                                <>
                                    <div className={`calendar-day-num ${cell.isToday ? 'today' : ''}`}>
                                        {cell.day}
                                    </div>
                                    {cell.tasks.slice(0, 3).map(task => (
                                        <div
                                            key={task.id}
                                            className="calendar-task-dot"
                                            style={{
                                                background: task.status === 'done'
                                                    ? 'rgba(16, 185, 129, 0.15)'
                                                    : `${getProjectColor(task.projectId)}22`,
                                                color: task.status === 'done' ? '#10b981' : getProjectColor(task.projectId)
                                            }}
                                            onClick={() => { setEditTask(task); setOpenModal('task'); }}
                                        >
                                            {task.title}
                                        </div>
                                    ))}
                                    {cell.tasks.length > 3 && (
                                        <div style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)', paddingLeft: 4 }}>
                                            +{cell.tasks.length - 3} daha
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const views: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
        { id: 'kanban', label: 'Kanban', icon: <LayoutGrid size={14} /> },
        { id: 'list', label: 'Liste', icon: <List size={14} /> },
        { id: 'tree', label: 'Ağaç', icon: <GitBranch size={14} /> },
        { id: 'calendar', label: 'Takvim', icon: <CalendarIcon size={14} /> },
    ];

    return (
        <div>
            {/* Toolbar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 20 }}>
                {/* View Tabs */}
                <div className="tabs">
                    {views.map(v => (
                        <button
                            key={v.id}
                            className={`tab ${viewMode === v.id ? 'active' : ''}`}
                            onClick={() => setViewMode(v.id)}
                        >
                            {v.icon} {v.label}
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="search-bar" style={{ flex: 1, minWidth: 200, maxWidth: 320 }}>
                    <Search size={16} />
                    <input
                        placeholder="Görev ara..."
                        value={filter.search}
                        onChange={e => setFilter(prev => ({ ...prev, search: e.target.value }))}
                    />
                </div>

                {/* Filters */}
                <select
                    className="form-select"
                    style={{ width: 'auto', minWidth: 130 }}
                    value={filter.projectId}
                    onChange={e => setFilter(prev => ({ ...prev, projectId: e.target.value }))}
                >
                    <option value="all">Tüm Projeler</option>
                    {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                </select>

                <select
                    className="form-select"
                    style={{ width: 'auto', minWidth: 120 }}
                    value={filter.priority}
                    onChange={e => setFilter(prev => ({ ...prev, priority: e.target.value as any }))}
                >
                    <option value="all">Tüm Öncelikler</option>
                    {Object.entries(PRIORITY_LABELS).map(([k, l]) => (
                        <option key={k} value={k}>{l}</option>
                    ))}
                </select>

                <button
                    className={`btn btn-sm ${showArchived ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setShowArchived(!showArchived)}
                >
                    <Archive size={14} /> {showArchived ? 'Aktifler' : 'Arşiv'}
                </button>
            </div>

            {/* View Content */}
            {viewMode === 'kanban' && <KanbanView />}
            {viewMode === 'list' && <ListView />}
            {viewMode === 'tree' && <TreeView />}
            {viewMode === 'calendar' && <CalendarView />}

            {/* Task Form Modal */}
            <TaskForm
                isOpen={openModal === 'task'}
                onClose={() => { setOpenModal(null); setEditTask(null); setParentId(null); }}
                editTask={editTask}
                parentId={parentId}
            />
        </div>
    );
}
