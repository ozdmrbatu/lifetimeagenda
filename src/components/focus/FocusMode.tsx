'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '@/lib/store';
import { Task } from '@/lib/types';
import { Play, Pause, Square, CheckCircle, X, RotateCcw, SkipForward, Maximize2, Minimize2 } from 'lucide-react';

export default function FocusMode({ onExit }: { onExit: () => void }) {
    const { state, updateTask } = useApp();
    const { tasks, projects } = state;

    // Timer State
    const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes
    const [isActive, setIsActive] = useState(false);
    const [initialTime, setInitialTime] = useState(25 * 60);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // Active Task State
    const [activeTask, setActiveTask] = useState<Task | null>(null);

    // Find the most relevant task on mount
    useEffect(() => {
        const inProgress = tasks.find(t => t.status === 'in-progress' && !t.archived);
        if (inProgress) {
            setActiveTask(inProgress);
        } else {
            const highPriority = tasks.find(t => t.status === 'todo' && t.priority === 'high' && !t.archived);
            if (highPriority) {
                setActiveTask(highPriority);
            } else {
                const anyTodo = tasks.find(t => t.status === 'todo' && !t.archived);
                setActiveTask(anyTodo || null);
            }
        }
    }, [tasks]);

    // Timer Logic
    useEffect(() => {
        if (isActive && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => prev - 1);
            }, 1000);
        } else if (timeLeft === 0) {
            setIsActive(false);
            if (timerRef.current) clearInterval(timerRef.current);
            // Optional: Play sound or notification
        }

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isActive, timeLeft]);

    const toggleTimer = () => setIsActive(!isActive);

    const resetTimer = () => {
        setIsActive(false);
        setTimeLeft(initialTime);
    };

    const handleCompleteTask = () => {
        if (activeTask) {
            updateTask(activeTask.id, { status: 'done', progress: 100 });
            setIsActive(false); // Pause timer on completion
            // Task effect will search for next task automatically or we can trigger it
        }
    };

    const formatSeconds = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const activeProjectName = activeTask ? projects.find(p => p.id === activeTask.projectId)?.name : null;

    return (
        <div className="focus-mode-overlay">
            {/* Background Effects */}
            <div className="ambient-light"></div>
            <div className="ambient-light-2"></div>

            {/* Close Button */}
            <button className="close-btn" onClick={onExit} title="Odak Modundan Çık">
                <X size={24} />
            </button>

            {/* Main Content */}
            <div className="focus-container">

                {/* Timer Display */}
                <div className="timer-display">
                    {formatSeconds(timeLeft)}
                </div>

                {/* Active Task Card */}
                <div className="task-card">
                    {activeTask ? (
                        <>
                            <div className="task-label">ŞU ANKİ ODAK</div>
                            <h2 className="task-title">{activeTask.title}</h2>
                            {activeTask.description && (
                                <p className="task-desc">{activeTask.description}</p>
                            )}
                            <div className="task-meta">
                                {activeProjectName && <span className="tag">{activeProjectName}</span>}
                                {activeTask.priority && <span className={`tag ${activeTask.priority}`}>{activeTask.priority.toUpperCase()}</span>}
                            </div>
                        </>
                    ) : (
                        <div className="no-task">
                            <h2>🎉 Bütün Görevler Tamamlandı!</h2>
                            <p>Harika bir iş çıkardın.</p>
                        </div>
                    )}
                </div>

                {/* Controls */}
                <div className="controls">
                    <button className="control-btn secondary" onClick={resetTimer}>
                        <RotateCcw size={24} />
                    </button>

                    <button className={`control-btn primary ${isActive ? 'active' : ''}`} onClick={toggleTimer}>
                        {isActive ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" />}
                    </button>

                    <button className="control-btn secondary" onClick={handleCompleteTask} disabled={!activeTask}>
                        <CheckCircle size={24} />
                    </button>
                </div>

                <div className="stats">
                    <span>Otomatik Odaklanma Modu</span>
                </div>
            </div>

            <style jsx>{`
                .focus-mode-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(15, 23, 42, 0.9); /* Translucent dark blue */
                    backdrop-filter: blur(24px); /* Heavy blur of the underlying app */
                    -webkit-backdrop-filter: blur(24px);
                    z-index: 1000;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    overflow: hidden;
                    font-family: 'Inter', sans-serif;
                    opacity: 0;
                    animation: fadeIn 0.5s ease-out forwards;
                }

                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                .ambient-light {
                    position: absolute;
                    width: 100vmin; /* Responsive to viewport size */
                    height: 100vmin;
                    background: radial-gradient(circle, rgba(59, 130, 246, 0.12) 0%, rgba(0,0,0,0) 60%);
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    pointer-events: none;
                    z-index: 0;
                    animation: breathe 10s infinite ease-in-out;
                }

                .ambient-light-2 {
                    position: absolute;
                    width: 80vmin;
                    height: 80vmin;
                    background: radial-gradient(circle, rgba(139, 92, 246, 0.08) 0%, rgba(0,0,0,0) 60%);
                    top: 20%;
                    left: 20%;
                    transform: translate(-50%, -50%);
                    pointer-events: none;
                    z-index: 0;
                    animation: floatLight 15s infinite ease-in-out;
                }
                
                @keyframes floatLight {
                    0%, 100% { transform: translate(-50%, -50%); }
                    50% { transform: translate(-45%, -45%); }
                }

                @keyframes breathe {
                    0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.8; }
                    50% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
                }

                .close-btn {
                    position: absolute;
                    top: 24px;
                    right: 24px;
                    background: transparent;
                    border: none;
                    color: rgba(255,255,255,0.5);
                    cursor: pointer;
                    padding: 8px;
                    border-radius: 50%;
                    transition: all 0.2s;
                    z-index: 10;
                }

                .close-btn:hover {
                    background: rgba(255,255,255,0.1);
                    color: white;
                }

                .focus-container {
                    position: relative;
                    z-index: 1;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    width: 100%;
                    max-width: 480px;
                    padding: 0 20px;
                }

                .timer-display {
                    font-size: 8rem;
                    font-weight: 200;
                    letter-spacing: -2px;
                    color: white;
                    font-variant-numeric: tabular-nums;
                    margin-bottom: 40px;
                    text-shadow: 0 10px 30px rgba(0,0,0,0.5);
                }

                .task-card {
                    background: rgba(255, 255, 255, 0.05);
                    backdrop-filter: blur(12px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    padding: 32px;
                    border-radius: 24px;
                    width: 100%;
                    text-align: center;
                    margin-bottom: 40px;
                    box-shadow: 0 20px 40px -10px rgba(0,0,0,0.5);
                    transition: transform 0.3s ease;
                }

                .task-card:hover {
                    transform: translateY(-2px);
                    background: rgba(255, 255, 255, 0.08);
                }

                .task-label {
                    font-size: 0.75rem;
                    text-transform: uppercase;
                    letter-spacing: 0.2em;
                    color: rgba(255,255,255,0.5);
                    margin-bottom: 16px;
                }

                .task-title {
                    font-size: 1.5rem;
                    font-weight: 600;
                    margin-bottom: 12px;
                    line-height: 1.4;
                    color: white;
                }

                .task-desc {
                    font-size: 0.9rem;
                    color: rgba(255,255,255,0.6);
                    margin-bottom: 20px;
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }

                .task-meta {
                    display: flex;
                    justify-content: center;
                    gap: 8px;
                }

                .tag {
                    font-size: 0.7rem;
                    padding: 4px 10px;
                    border-radius: 99px;
                    background: rgba(255,255,255,0.1);
                    color: rgba(255,255,255,0.8);
                }
                
                .tag.high { background: rgba(239, 68, 68, 0.2); color: #fca5a5; }
                .tag.medium { background: rgba(245, 158, 11, 0.2); color: #fcd34d; }
                .tag.low { background: rgba(16, 185, 129, 0.2); color: #6ee7b7; }

                .controls {
                    display: flex;
                    align-items: center;
                    gap: 32px;
                    margin-bottom: 40px;
                }

                .control-btn {
                    border: none;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                }

                .control-btn.primary {
                    width: 80px;
                    height: 80px;
                    border-radius: 50%;
                    background: white;
                    color: #0f172a;
                    box-shadow: 0 0 40px rgba(255,255,255,0.1);
                }

                .control-btn.primary:hover {
                    transform: scale(1.05);
                    box-shadow: 0 0 60px rgba(255,255,255,0.2);
                }
                
                .control-btn.primary:active {
                    transform: scale(0.95);
                }

                .control-btn.secondary {
                    width: 56px;
                    height: 56px;
                    border-radius: 50%;
                    background: rgba(255,255,255,0.1);
                    color: white;
                    border: 1px solid rgba(255,255,255,0.05);
                }

                .control-btn.secondary:hover {
                    background: rgba(255,255,255,0.2);
                    transform: translateY(-2px);
                }
                
                .control-btn:disabled {
                    opacity: 0.3;
                    cursor: not-allowed;
                    transform: none;
                }

                .stats {
                    font-size: 0.75rem;
                    color: rgba(255,255,255,0.3);
                }

                /* Mobile Adjustment */
                @media (max-width: 640px) {
                    .timer-display { font-size: 5rem; }
                    .task-card { padding: 24px; }
                }
            `}</style>
        </div>
    );
}
