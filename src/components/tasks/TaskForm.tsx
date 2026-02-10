'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import { Task, TaskStatus, TaskPriority, RepeatRule, TASK_TAGS, STATUS_LABELS, PRIORITY_LABELS } from '@/lib/types';
import { generateId, now } from '@/lib/utils';
import Modal from '@/components/ui/Modal';
import { Check, Trash2, Plus } from 'lucide-react';

interface TaskFormProps {
    isOpen: boolean;
    onClose: () => void;
    editTask?: Task | null;
    parentId?: string | null;
    initialDate?: string;
}

export default function TaskForm({ isOpen, onClose, editTask, parentId, initialDate }: TaskFormProps) {
    const { state, addTask, updateTask } = useApp();
    const { projects } = state;

    const [title, setTitle] = useState(editTask?.title || '');
    const [description, setDescription] = useState(editTask?.description || '');
    const [projectId, setProjectId] = useState(editTask?.projectId || projects[0]?.id || '');
    const [status, setStatus] = useState<TaskStatus>(editTask?.status || 'todo');
    const [priority, setPriority] = useState<TaskPriority>(editTask?.priority || 'medium');
    const [startDate, setStartDate] = useState(editTask?.startDate || initialDate || '');
    const [dueDate, setDueDate] = useState(editTask?.dueDate || initialDate || '');
    const [estimatedHours, setEstimatedHours] = useState(editTask?.estimatedHours?.toString() || '');
    const [progress, setProgress] = useState(editTask?.progress?.toString() || '0');
    const [tags, setTags] = useState<string[]>(editTask?.tags || []);
    const [repeatRule, setRepeatRule] = useState<RepeatRule>(editTask?.repeatRule || 'none');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        const taskData = {
            userId: state.user.id,
            projectId,
            parentTaskId: parentId || editTask?.parentTaskId || null,
            title: title.trim(),
            description,
            status,
            priority,
            startDate: startDate || null,
            dueDate: dueDate || null,
            estimatedHours: estimatedHours ? parseFloat(estimatedHours) : null,
            actualHours: editTask?.actualHours || null,
            progress: parseInt(progress) || 0,
            tags,
            repeatRule,
            dependsOn: editTask?.dependsOn || null,
            orderIndex: editTask?.orderIndex || 0,
            archived: false,
        };

        if (editTask) {
            updateTask(editTask.id, taskData);
        } else {
            addTask(taskData);
        }

        onClose();
        // Reset form
        setTitle(''); setDescription(''); setStatus('todo'); setPriority('medium');
        setStartDate(''); setDueDate(''); setEstimatedHours(''); setProgress('0');
        setTags([]); setRepeatRule('none');
    };

    const toggleTag = (tag: string) => {
        setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={editTask ? 'Görevi Düzenle' : parentId ? 'Alt Görev Ekle' : 'Yeni Görev'}
            footer={
                <>
                    <button className="btn btn-secondary" onClick={onClose}>İptal</button>
                    <button className="btn btn-primary" onClick={handleSubmit}>
                        {editTask ? 'Güncelle' : 'Oluştur'}
                    </button>
                </>
            }
        >
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label className="form-label">Başlık *</label>
                    <input
                        className="form-input"
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        placeholder="Görev başlığı..."
                        required
                        autoFocus
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Açıklama</label>
                    <textarea
                        className="form-textarea"
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        placeholder="Detaylı açıklama..."
                        rows={3}
                    />
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Proje</label>
                        <select className="form-select" value={projectId} onChange={e => setProjectId(e.target.value)}>
                            {projects.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Durum</label>
                        <select className="form-select" value={status} onChange={e => setStatus(e.target.value as TaskStatus)}>
                            {Object.entries(STATUS_LABELS).map(([key, label]) => (
                                <option key={key} value={key}>{label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Öncelik</label>
                        <select className="form-select" value={priority} onChange={e => setPriority(e.target.value as TaskPriority)}>
                            {Object.entries(PRIORITY_LABELS).map(([key, label]) => (
                                <option key={key} value={key}>{label}</option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Tekrar</label>
                        <select className="form-select" value={repeatRule} onChange={e => setRepeatRule(e.target.value as RepeatRule)}>
                            <option value="none">Tekrarsız</option>
                            <option value="daily">Günlük</option>
                            <option value="weekly">Haftalık</option>
                            <option value="monthly">Aylık</option>
                        </select>
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Başlangıç</label>
                        <input
                            className="form-input"
                            type="date"
                            value={startDate}
                            onChange={e => setStartDate(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Son Tarih</label>
                        <input
                            className="form-input"
                            type="date"
                            value={dueDate}
                            onChange={e => setDueDate(e.target.value)}
                        />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Tahmini Süre (saat)</label>
                        <input
                            className="form-input"
                            type="number"
                            min="0"
                            step="0.5"
                            value={estimatedHours}
                            onChange={e => setEstimatedHours(e.target.value)}
                            placeholder="Ör: 4"
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">İlerleme (%{progress})</label>
                        {/* If validation determines progress is driven by subtasks, disable this */}
                        <input
                            type="range"
                            min="0"
                            max="100"
                            step="5"
                            value={progress}
                            onChange={e => setProgress(e.target.value)}
                            style={{ width: '100%', marginTop: 8 }}
                            disabled={!!(editTask && state.tasks.filter(t => t.parentTaskId === editTask.id && !t.archived).length > 0)}
                        />
                        {editTask && state.tasks.filter(t => t.parentTaskId === editTask.id && !t.archived).length > 0 && (
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginTop: 4 }}>
                                Alt görevlere göre otomatik hesaplanır
                            </div>
                        )}
                    </div>
                </div>

                {/* Subtasks / Checklist Section */}
                {editTask && (
                    <div className="form-group" style={{ marginTop: 12, padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 12 }}>
                        <label className="form-label" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span>Alt Görevler / Kontrol Listesi</span>
                            <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-tertiary)' }}>
                                {state.tasks.filter(t => t.parentTaskId === editTask.id && !t.archived && t.status === 'done').length} / {state.tasks.filter(t => t.parentTaskId === editTask.id && !t.archived).length}
                            </span>
                        </label>

                        {/* List Existing Subtasks */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                            {state.tasks
                                .filter(t => t.parentTaskId === editTask.id && !t.archived)
                                .sort((a, b) => a.orderIndex - b.orderIndex) // Simple sort by order or creation
                                .map(subtask => (
                                    <div key={subtask.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
                                        <button
                                            type="button"
                                            onClick={() => updateTask(subtask.id, {
                                                status: subtask.status === 'done' ? 'todo' : 'done',
                                                progress: subtask.status === 'done' ? 0 : 100
                                            })}
                                            style={{
                                                width: 20, height: 20, borderRadius: 6,
                                                border: `2px solid ${subtask.status === 'done' ? '#10b981' : 'var(--border-color)'}`,
                                                background: subtask.status === 'done' ? '#10b981' : 'transparent',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                color: 'white', cursor: 'pointer', flexShrink: 0
                                            }}
                                        >
                                            {subtask.status === 'done' && <Check size={14} />}
                                        </button>
                                        <span style={{
                                            flex: 1,
                                            fontSize: '0.9rem',
                                            textDecoration: subtask.status === 'done' ? 'line-through' : 'none',
                                            color: subtask.status === 'done' ? 'var(--text-tertiary)' : 'var(--text-primary)'
                                        }}>
                                            {subtask.title}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => updateTask(subtask.id, { archived: true })}
                                            style={{ color: '#ef4444', opacity: 0.6, cursor: 'pointer', background: 'none', border: 'none' }}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                        </div>

                        {/* Add New Subtask Input */}
                        <div style={{ display: 'flex', gap: 8 }}>
                            <input
                                className="form-input"
                                placeholder="Yeni alt görev ekle..."
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        const val = e.currentTarget.value.trim();
                                        if (val) {
                                            addTask({
                                                userId: state.user.id,
                                                projectId: editTask.projectId,
                                                parentTaskId: editTask.id,
                                                title: val,
                                                description: '',
                                                status: 'todo',
                                                priority: 'medium',
                                                startDate: null, dueDate: null,
                                                estimatedHours: null, actualHours: null,
                                                progress: 0, tags: [], repeatRule: 'none',
                                                dependsOn: null, orderIndex: 0, archived: false
                                            });
                                            e.currentTarget.value = '';
                                        }
                                    }
                                }}
                            />
                            <button
                                type="button"
                                className="btn btn-secondary btn-icon"
                                onClick={(e) => {
                                    // Access the sibling input value
                                    const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                    const val = input.value.trim();
                                    if (val) {
                                        addTask({
                                            userId: state.user.id,
                                            projectId: editTask.projectId,
                                            parentTaskId: editTask.id,
                                            title: val,
                                            description: '',
                                            status: 'todo',
                                            priority: 'medium',
                                            startDate: null, dueDate: null,
                                            estimatedHours: null, actualHours: null,
                                            progress: 0, tags: [], repeatRule: 'none',
                                            dependsOn: null, orderIndex: 0, archived: false
                                        });
                                        input.value = '';
                                    }
                                }}
                            >
                                <Plus size={18} />
                            </button>
                        </div>
                    </div>
                )}

                <div className="form-group">
                    <label className="form-label">Etiketler</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {TASK_TAGS.map(tag => (
                            <button
                                key={tag}
                                type="button"
                                className={`tag ${tags.includes(tag) ? '' : ''}`}
                                onClick={() => toggleTag(tag)}
                                style={{
                                    cursor: 'pointer',
                                    background: tags.includes(tag) ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                                    color: tags.includes(tag) ? 'white' : 'var(--text-secondary)',
                                    border: `1px solid ${tags.includes(tag) ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                                }}
                            >
                                {tag}
                            </button>
                        ))}
                    </div>
                </div>
            </form>
        </Modal>
    );
}
