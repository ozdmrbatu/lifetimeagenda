'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { Note, TASK_TAGS } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import Modal from '@/components/ui/Modal';
import {
    Plus, Search, Pin, Edit2, Trash2, StickyNote, Tag
} from 'lucide-react';

interface NotesPageProps {
    openModal: string | null;
    setOpenModal: (m: string | null) => void;
}

export default function NotesPage({ openModal, setOpenModal }: NotesPageProps) {
    const { state, addNote, dispatch } = useApp();
    const { notes } = state;

    const [searchQ, setSearchQ] = useState('');
    const [filterTag, setFilterTag] = useState<string>('all');
    const [editNote, setEditNote] = useState<Note | null>(null);

    // Form
    const [formTitle, setFormTitle] = useState('');
    const [formContent, setFormContent] = useState('');
    const [formTags, setFormTags] = useState<string[]>([]);
    const [formImportance, setFormImportance] = useState<'low' | 'medium' | 'high'>('medium');
    const [formPinned, setFormPinned] = useState(false);

    const filteredNotes = useMemo(() => {
        let filtered = [...notes].sort((a, b) => {
            if (a.pinned && !b.pinned) return -1;
            if (!a.pinned && b.pinned) return 1;
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
        if (searchQ) {
            const q = searchQ.toLowerCase();
            filtered = filtered.filter(n =>
                n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
            );
        }
        if (filterTag !== 'all') {
            filtered = filtered.filter(n => n.tags.includes(filterTag));
        }
        return filtered;
    }, [notes, searchQ, filterTag]);

    const openForm = (note?: Note) => {
        if (note) {
            setEditNote(note);
            setFormTitle(note.title);
            setFormContent(note.content);
            setFormTags(note.tags);
            setFormImportance(note.importance);
            setFormPinned(note.pinned);
        } else {
            setEditNote(null);
            setFormTitle(''); setFormContent(''); setFormTags([]);
            setFormImportance('medium'); setFormPinned(false);
        }
        setOpenModal('note');
    };

    const handleSubmit = () => {
        if (!formTitle.trim()) return;
        const data = {
            userId: state.user.id,
            title: formTitle.trim(),
            content: formContent,
            pinned: formPinned,
            tags: formTags,
            importance: formImportance,
        };

        if (editNote) {
            dispatch({ type: 'UPDATE_NOTE', payload: { id: editNote.id, data } });
        } else {
            addNote(data);
        }
        setOpenModal(null);
        setEditNote(null);
    };

    const toggleTag = (tag: string) => {
        setFormTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
    };

    const importanceColors = { low: '#10b981', medium: '#f59e0b', high: '#ef4444' };
    const importanceLabels = { low: 'Düşük', medium: 'Orta', high: 'Yüksek' };

    return (
        <div>
            {/* Toolbar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 20 }}>
                <div className="search-bar" style={{ flex: 1, minWidth: 200, maxWidth: 360 }}>
                    <Search size={16} />
                    <input
                        placeholder="Not ara..."
                        value={searchQ}
                        onChange={e => setSearchQ(e.target.value)}
                    />
                </div>
                <select
                    className="form-select"
                    style={{ width: 'auto', minWidth: 130 }}
                    value={filterTag}
                    onChange={e => setFilterTag(e.target.value)}
                >
                    <option value="all">Tüm Etiketler</option>
                    {TASK_TAGS.map(t => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                </select>
            </div>

            {/* Notes Grid */}
            {filteredNotes.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">📝</div>
                        <div className="empty-state-title">Henüz not yok</div>
                        <div className="empty-state-text">Hızlı bir not ekleyerek başlayın!</div>
                        <button className="btn btn-primary" onClick={() => openForm()}>
                            <Plus size={16} /> Not Ekle
                        </button>
                    </div>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                    gap: 16
                }}>
                    {filteredNotes.map(note => (
                        <div key={note.id} className={`note-card ${note.pinned ? 'pinned' : ''}`}>
                            {note.pinned && <div className="note-pin">📌</div>}
                            <div className="note-title" onClick={() => openForm(note)}>{note.title}</div>
                            <div className="note-content-preview">{note.content}</div>
                            <div className="note-footer">
                                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                    {note.tags.map(tag => (
                                        <span key={tag} className="tag">{tag}</span>
                                    ))}
                                    <span
                                        className="badge"
                                        style={{ background: `${importanceColors[note.importance]}20`, color: importanceColors[note.importance] }}
                                    >
                                        {importanceLabels[note.importance]}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', gap: 4 }}>
                                    <button
                                        className="btn btn-ghost btn-icon btn-sm"
                                        onClick={() => dispatch({ type: 'TOGGLE_PIN_NOTE', payload: note.id })}
                                        title={note.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}
                                    >
                                        <Pin size={14} />
                                    </button>
                                    <button
                                        className="btn btn-ghost btn-icon btn-sm"
                                        onClick={() => dispatch({ type: 'DELETE_NOTE', payload: note.id })}
                                        style={{ color: '#ef4444' }}
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginTop: 6 }}>
                                {formatDate(note.updatedAt, 'dd MMM yyyy HH:mm')}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Note Form Modal */}
            <Modal
                isOpen={openModal === 'note'}
                onClose={() => { setOpenModal(null); setEditNote(null); }}
                title={editNote ? 'Notu Düzenle' : 'Yeni Not'}
                footer={
                    <>
                        <button className="btn btn-secondary" onClick={() => setOpenModal(null)}>İptal</button>
                        <button className="btn btn-primary" onClick={handleSubmit}>
                            {editNote ? 'Güncelle' : 'Kaydet'}
                        </button>
                    </>
                }
            >
                <div className="form-group">
                    <label className="form-label">Başlık *</label>
                    <input className="form-input" value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="Not başlığı..." autoFocus />
                </div>
                <div className="form-group">
                    <label className="form-label">İçerik</label>
                    <textarea className="form-textarea" value={formContent} onChange={e => setFormContent(e.target.value)} placeholder="Not içeriği..." rows={6} />
                </div>
                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Önem</label>
                        <select className="form-select" value={formImportance} onChange={e => setFormImportance(e.target.value as any)}>
                            <option value="low">Düşük</option>
                            <option value="medium">Orta</option>
                            <option value="high">Yüksek</option>
                        </select>
                    </div>
                    <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.9rem' }}>
                            <input type="checkbox" checked={formPinned} onChange={e => setFormPinned(e.target.checked)} />
                            📌 Sabitle
                        </label>
                    </div>
                </div>
                <div className="form-group">
                    <label className="form-label">Etiketler</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {TASK_TAGS.map(tag => (
                            <button
                                key={tag}
                                type="button"
                                className="tag"
                                onClick={() => toggleTag(tag)}
                                style={{
                                    cursor: 'pointer',
                                    background: formTags.includes(tag) ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                                    color: formTags.includes(tag) ? 'white' : 'var(--text-secondary)',
                                    border: `1px solid ${formTags.includes(tag) ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                                }}
                            >
                                {tag}
                            </button>
                        ))}
                    </div>
                </div>
            </Modal>
        </div>
    );
}
