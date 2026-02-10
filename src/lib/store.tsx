'use client';
// ============================================
// Kişisel Ajanda - Global State (Context + localStorage)
// ============================================

import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import {
    User, Project, Task, Note, Reminder, Transaction, Goal, SavingsMovement,
    CreditCard, CreditCardPayment, Installment, Theme, TaskStatus
} from '@/lib/types';
import { generateId, now, calculateTaskProgress } from '@/lib/utils';
import {
    seedUser, seedProjects, seedTasks, seedNotes,
    seedReminders, seedTransactions, seedGoals, seedSavingsMovements,
    seedCreditCards, seedCreditCardPayments, seedInstallments
} from '@/lib/seed';

// ---- State Shape ----
interface AppState {
    user: User;
    projects: Project[];
    tasks: Task[];
    notes: Note[];
    reminders: Reminder[];
    transactions: Transaction[];
    goals: Goal[];
    savingsMovements: SavingsMovement[];
    creditCards: CreditCard[];
    creditCardPayments: CreditCardPayment[];
    installments: Installment[];
    initialized: boolean;
}

// ---- Actions ----
type Action =
    | { type: 'INIT'; payload: AppState }
    | { type: 'SET_THEME'; payload: Theme }
    | { type: 'UPDATE_USER'; payload: Partial<User> }
    | { type: 'UPDATE_SETTINGS'; payload: Partial<User['settings']> }
    // Projects
    | { type: 'ADD_PROJECT'; payload: Project }
    | { type: 'UPDATE_PROJECT'; payload: { id: string; data: Partial<Project> } }
    | { type: 'DELETE_PROJECT'; payload: string }
    // Tasks
    | { type: 'ADD_TASK'; payload: Task }
    | { type: 'UPDATE_TASK'; payload: { id: string; data: Partial<Task> } }
    | { type: 'DELETE_TASK'; payload: string }
    | { type: 'ARCHIVE_TASK'; payload: string }
    | { type: 'RESTORE_TASK'; payload: string }
    | { type: 'MOVE_TASK'; payload: { taskId: string; newParentId: string | null; newProjectId?: string } }
    | { type: 'REORDER_TASKS'; payload: { tasks: Task[] } }
    // Notes
    | { type: 'ADD_NOTE'; payload: Note }
    | { type: 'UPDATE_NOTE'; payload: { id: string; data: Partial<Note> } }
    | { type: 'DELETE_NOTE'; payload: string }
    | { type: 'TOGGLE_PIN_NOTE'; payload: string }
    // Reminders
    | { type: 'ADD_REMINDER'; payload: Reminder }
    | { type: 'UPDATE_REMINDER'; payload: { id: string; data: Partial<Reminder> } }
    | { type: 'DELETE_REMINDER'; payload: string }
    | { type: 'COMPLETE_REMINDER'; payload: string }
    // Transactions
    | { type: 'ADD_TRANSACTION'; payload: Transaction }
    | { type: 'UPDATE_TRANSACTION'; payload: { id: string; data: Partial<Transaction> } }
    | { type: 'DELETE_TRANSACTION'; payload: string }
    // Goals
    | { type: 'ADD_GOAL'; payload: Goal }
    | { type: 'UPDATE_GOAL'; payload: { id: string; data: Partial<Goal> } }
    | { type: 'DELETE_GOAL'; payload: string }
    | { type: 'ADD_SAVINGS_MOVEMENT'; payload: SavingsMovement }
    // Credit Cards
    | { type: 'ADD_CREDIT_CARD'; payload: CreditCard }
    | { type: 'UPDATE_CREDIT_CARD'; payload: { id: string; data: Partial<CreditCard> } }
    | { type: 'DELETE_CREDIT_CARD'; payload: string }
    | { type: 'ADD_CARD_PAYMENT'; payload: CreditCardPayment }
    | { type: 'ADD_INSTALLMENT'; payload: Installment }
    | { type: 'UPDATE_INSTALLMENT'; payload: { id: string; data: Partial<Installment> } }
    | { type: 'DELETE_INSTALLMENT'; payload: string }
    // Reset
    | { type: 'RESET_DATA' };

// ---- Reducer ----
function appReducer(state: AppState, action: Action): AppState {
    switch (action.type) {
        case 'INIT':
            return { ...action.payload, initialized: true };

        case 'SET_THEME':
            return {
                ...state,
                user: { ...state.user, settings: { ...state.user.settings, theme: action.payload } }
            };

        case 'UPDATE_USER':
            return { ...state, user: { ...state.user, ...action.payload } };

        case 'UPDATE_SETTINGS':
            return {
                ...state,
                user: { ...state.user, settings: { ...state.user.settings, ...action.payload } }
            };

        // Projects
        case 'ADD_PROJECT':
            return { ...state, projects: [...state.projects, action.payload] };
        case 'UPDATE_PROJECT':
            return {
                ...state,
                projects: state.projects.map(p =>
                    p.id === action.payload.id ? { ...p, ...action.payload.data, updatedAt: now() } : p
                )
            };
        case 'DELETE_PROJECT':
            return {
                ...state,
                projects: state.projects.filter(p => p.id !== action.payload),
                tasks: state.tasks.filter(t => t.projectId !== action.payload)
            };

        // Tasks
        case 'ADD_TASK':
            return { ...state, tasks: [...state.tasks, action.payload] };
        case 'UPDATE_TASK':
            return {
                ...state,
                tasks: state.tasks.map(t =>
                    t.id === action.payload.id ? { ...t, ...action.payload.data, updatedAt: now() } : t
                )
            };
        case 'DELETE_TASK': {
            // Delete task and all descendants recursively
            const toDelete = new Set<string>();
            const findDescendants = (id: string) => {
                toDelete.add(id);
                state.tasks.filter(t => t.parentTaskId === id).forEach(t => findDescendants(t.id));
            };
            findDescendants(action.payload);
            return { ...state, tasks: state.tasks.filter(t => !toDelete.has(t.id)) };
        }
        case 'ARCHIVE_TASK':
            return {
                ...state,
                tasks: state.tasks.map(t =>
                    t.id === action.payload ? { ...t, archived: true, updatedAt: now() } : t
                )
            };
        case 'RESTORE_TASK':
            return {
                ...state,
                tasks: state.tasks.map(t =>
                    t.id === action.payload ? { ...t, archived: false, updatedAt: now() } : t
                )
            };
        case 'MOVE_TASK':
            return {
                ...state,
                tasks: state.tasks.map(t =>
                    t.id === action.payload.taskId
                        ? {
                            ...t,
                            parentTaskId: action.payload.newParentId,
                            ...(action.payload.newProjectId ? { projectId: action.payload.newProjectId } : {}),
                            updatedAt: now()
                        }
                        : t
                )
            };
        case 'REORDER_TASKS':
            return { ...state, tasks: action.payload.tasks };

        // Notes
        case 'ADD_NOTE':
            return { ...state, notes: [...state.notes, action.payload] };
        case 'UPDATE_NOTE':
            return {
                ...state,
                notes: state.notes.map(n =>
                    n.id === action.payload.id ? { ...n, ...action.payload.data, updatedAt: now() } : n
                )
            };
        case 'DELETE_NOTE':
            return { ...state, notes: state.notes.filter(n => n.id !== action.payload) };
        case 'TOGGLE_PIN_NOTE':
            return {
                ...state,
                notes: state.notes.map(n =>
                    n.id === action.payload ? { ...n, pinned: !n.pinned, updatedAt: now() } : n
                )
            };

        // Reminders
        case 'ADD_REMINDER':
            return { ...state, reminders: [...state.reminders, action.payload] };
        case 'UPDATE_REMINDER':
            return {
                ...state,
                reminders: state.reminders.map(r =>
                    r.id === action.payload.id ? { ...r, ...action.payload.data } : r
                )
            };
        case 'DELETE_REMINDER':
            return { ...state, reminders: state.reminders.filter(r => r.id !== action.payload) };
        case 'COMPLETE_REMINDER':
            return {
                ...state,
                reminders: state.reminders.map(r =>
                    r.id === action.payload ? { ...r, completed: true } : r
                )
            };

        // Transactions
        case 'ADD_TRANSACTION':
            return { ...state, transactions: [...state.transactions, action.payload] };
        case 'UPDATE_TRANSACTION':
            return {
                ...state,
                transactions: state.transactions.map(t =>
                    t.id === action.payload.id ? { ...t, ...action.payload.data } : t
                )
            };
        case 'DELETE_TRANSACTION':
            return { ...state, transactions: state.transactions.filter(t => t.id !== action.payload) };

        // Goals
        case 'ADD_GOAL':
            return { ...state, goals: [...state.goals, action.payload] };
        case 'UPDATE_GOAL':
            return {
                ...state,
                goals: state.goals.map(g =>
                    g.id === action.payload.id ? { ...g, ...action.payload.data, updatedAt: now() } : g
                )
            };
        case 'DELETE_GOAL':
            return {
                ...state,
                goals: state.goals.filter(g => g.id !== action.payload),
                savingsMovements: state.savingsMovements.filter(m => m.goalId !== action.payload)
            };
        case 'ADD_SAVINGS_MOVEMENT': {
            const movement = action.payload;
            const deltaAmount = movement.type === 'add' ? movement.amount : -movement.amount;
            return {
                ...state,
                savingsMovements: [...state.savingsMovements, movement],
                goals: state.goals.map(g =>
                    g.id === movement.goalId
                        ? { ...g, currentSaved: Math.max(0, g.currentSaved + deltaAmount), updatedAt: now() }
                        : g
                )
            };
        }

        // Credit Cards
        case 'ADD_CREDIT_CARD':
            return { ...state, creditCards: [...state.creditCards, action.payload] };
        case 'UPDATE_CREDIT_CARD':
            return {
                ...state,
                creditCards: state.creditCards.map(c =>
                    c.id === action.payload.id ? { ...c, ...action.payload.data, updatedAt: now() } : c
                )
            };
        case 'DELETE_CREDIT_CARD':
            return {
                ...state,
                creditCards: state.creditCards.filter(c => c.id !== action.payload),
                creditCardPayments: state.creditCardPayments.filter(p => p.cardId !== action.payload),
                installments: state.installments.filter(i => i.cardId !== action.payload)
            };
        case 'ADD_CARD_PAYMENT': {
            const payment = action.payload;
            return {
                ...state,
                creditCardPayments: [...state.creditCardPayments, payment],
                creditCards: state.creditCards.map(c => {
                    if (c.id === payment.cardId) {
                        const newDebt = Math.max(0, c.currentDebt - payment.amount);
                        return { ...c, currentDebt: newDebt, updatedAt: now() };
                    }
                    return c;
                })
            };
        }
        case 'ADD_INSTALLMENT':
            return { ...state, installments: [...state.installments, action.payload] };
        case 'UPDATE_INSTALLMENT':
            return {
                ...state,
                installments: state.installments.map(i =>
                    i.id === action.payload.id ? { ...i, ...action.payload.data } : i
                )
            };
        case 'DELETE_INSTALLMENT':
            return { ...state, installments: state.installments.filter(i => i.id !== action.payload) };

        case 'RESET_DATA':
            return getInitialState();

        default:
            return state;
    }
}

// ---- Initial State ----
function getInitialState(): AppState {
    return {
        user: seedUser,
        projects: seedProjects,
        tasks: seedTasks,
        notes: seedNotes,
        reminders: seedReminders,
        transactions: seedTransactions,
        goals: seedGoals,
        savingsMovements: seedSavingsMovements,
        creditCards: seedCreditCards,
        creditCardPayments: seedCreditCardPayments,
        installments: seedInstallments,
        initialized: false,
    };
}

// ---- localStorage helpers ----
const STORAGE_KEY = 'lifetime-agenda-data';

function saveToStorage(state: AppState) {
    // SSR safety - localStorage is not available on server
    if (typeof window === 'undefined') return;

    try {
        const data = {
            user: state.user,
            projects: state.projects,
            tasks: state.tasks,
            notes: state.notes,
            reminders: state.reminders,
            transactions: state.transactions,
            goals: state.goals,
            savingsMovements: state.savingsMovements,
            creditCards: state.creditCards,
            creditCardPayments: state.creditCardPayments,
            installments: state.installments,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
        console.error('Failed to save to localStorage:', e);
    }
}

function loadFromStorage(): AppState | null {
    // SSR safety - localStorage is not available on server
    if (typeof window === 'undefined') return null;

    try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (data) {
            const parsed = JSON.parse(data);
            const initial = getInitialState();
            // Provide defaults for all fields that might not exist in old saved data
            return {
                user: parsed.user || initial.user,
                projects: parsed.projects || initial.projects,
                tasks: parsed.tasks || initial.tasks,
                notes: parsed.notes || initial.notes,
                reminders: parsed.reminders || initial.reminders,
                transactions: parsed.transactions || initial.transactions,
                goals: parsed.goals || initial.goals,
                savingsMovements: parsed.savingsMovements || initial.savingsMovements,
                creditCards: parsed.creditCards || initial.creditCards,
                creditCardPayments: parsed.creditCardPayments || initial.creditCardPayments,
                installments: parsed.installments || initial.installments,
                initialized: true
            };
        }
    } catch (e) {
        console.error('Failed to load from localStorage:', e);
    }
    return null;
}

// ---- Context ----
interface AppContextType {
    state: AppState;
    dispatch: React.Dispatch<Action>;
    // Convenience methods
    addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => string;
    updateTask: (id: string, data: Partial<Task>) => void;
    deleteTask: (id: string) => void;
    toggleTaskStatus: (id: string, status: TaskStatus) => void;
    addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => void;
    addReminder: (reminder: Omit<Reminder, 'id' | 'createdAt'>) => void;
    addTransaction: (transaction: Omit<Transaction, 'id' | 'createdAt'>) => void;
    addGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => void;
    addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => void;
    addSavingsMovement: (movement: Omit<SavingsMovement, 'id'>) => void;
    addCreditCard: (card: Omit<CreditCard, 'id' | 'createdAt' | 'updatedAt'>) => void;
    addCardPayment: (payment: Omit<CreditCardPayment, 'id'>) => void;
    addInstallment: (installment: Omit<Installment, 'id' | 'createdAt'>) => void;
    getTaskProgress: (task: Task) => number;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
    const [state, dispatch] = useReducer(appReducer, getInitialState());

    // Load from localStorage on mount
    useEffect(() => {
        const saved = loadFromStorage();
        if (saved) {
            dispatch({ type: 'INIT', payload: saved });
        } else {
            // First time: use seed data
            const initial = getInitialState();
            dispatch({ type: 'INIT', payload: { ...initial, initialized: true } });
        }
    }, []);

    // Save to localStorage on state change
    useEffect(() => {
        if (state.initialized) {
            saveToStorage(state);
        }
    }, [state]);

    // Apply theme
    useEffect(() => {
        if (state.initialized) {
            document.documentElement.classList.toggle('dark', state.user.settings.theme === 'dark');
        }
    }, [state.user?.settings?.theme, state.initialized]);

    const addTask = useCallback((taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): string => {
        const id = generateId();
        const task: Task = { ...taskData, id, createdAt: now(), updatedAt: now() };
        dispatch({ type: 'ADD_TASK', payload: task });
        return id;
    }, []);

    const updateTask = useCallback((id: string, data: Partial<Task>) => {
        dispatch({ type: 'UPDATE_TASK', payload: { id, data } });
    }, []);

    const deleteTask = useCallback((id: string) => {
        dispatch({ type: 'DELETE_TASK', payload: id });
    }, []);

    const toggleTaskStatus = useCallback((id: string, status: TaskStatus) => {
        dispatch({
            type: 'UPDATE_TASK',
            payload: {
                id,
                data: {
                    status,
                    progress: status === 'done' ? 100 : undefined
                }
            }
        });
    }, []);

    const addNote = useCallback((noteData: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => {
        const note: Note = { ...noteData, id: generateId(), createdAt: now(), updatedAt: now() };
        dispatch({ type: 'ADD_NOTE', payload: note });
    }, []);

    const addReminder = useCallback((reminderData: Omit<Reminder, 'id' | 'createdAt'>) => {
        const reminder: Reminder = { ...reminderData, id: generateId(), createdAt: now() };
        dispatch({ type: 'ADD_REMINDER', payload: reminder });
    }, []);

    const addTransaction = useCallback((txnData: Omit<Transaction, 'id' | 'createdAt'>) => {
        const txn: Transaction = { ...txnData, id: generateId(), createdAt: now() };
        dispatch({ type: 'ADD_TRANSACTION', payload: txn });
    }, []);

    const addGoal = useCallback((goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => {
        const goal: Goal = { ...goalData, id: generateId(), createdAt: now(), updatedAt: now() };
        dispatch({ type: 'ADD_GOAL', payload: goal });
    }, []);

    const addProject = useCallback((projData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => {
        const project: Project = { ...projData, id: generateId(), createdAt: now(), updatedAt: now() };
        dispatch({ type: 'ADD_PROJECT', payload: project });
    }, []);

    const addSavingsMovement = useCallback((movData: Omit<SavingsMovement, 'id'>) => {
        const movement: SavingsMovement = { ...movData, id: generateId() };
        dispatch({ type: 'ADD_SAVINGS_MOVEMENT', payload: movement });
    }, []);

    const getTaskProgress = useCallback((task: Task): number => {
        return calculateTaskProgress(task, state.tasks);
    }, [state.tasks]);

    const addCreditCard = useCallback((cardData: Omit<CreditCard, 'id' | 'createdAt' | 'updatedAt'>) => {
        const card: CreditCard = { ...cardData, id: generateId(), createdAt: now(), updatedAt: now() };
        dispatch({ type: 'ADD_CREDIT_CARD', payload: card });
    }, []);

    const addCardPayment = useCallback((paymentData: Omit<CreditCardPayment, 'id'>) => {
        const payment: CreditCardPayment = { ...paymentData, id: generateId() };
        dispatch({ type: 'ADD_CARD_PAYMENT', payload: payment });
    }, []);

    const addInstallment = useCallback((installmentData: Omit<Installment, 'id' | 'createdAt'>) => {
        const installment: Installment = { ...installmentData, id: generateId(), createdAt: now() };
        dispatch({ type: 'ADD_INSTALLMENT', payload: installment });
    }, []);

    return (
        <AppContext.Provider value={{
            state,
            dispatch,
            addTask,
            updateTask,
            deleteTask,
            toggleTaskStatus,
            addNote,
            addReminder,
            addTransaction,
            addGoal,
            addProject,
            addSavingsMovement,
            addCreditCard,
            addCardPayment,
            addInstallment,
            getTaskProgress,
        }}>
            {children}
        </AppContext.Provider>
    );
}

export function useApp(): AppContextType {
    const context = useContext(AppContext);
    if (!context) throw new Error('useApp must be used within AppProvider');
    return context;
}
