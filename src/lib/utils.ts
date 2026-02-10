// ============================================
// Kişisel Ajanda - Yardımcı Fonksiyonlar
// ============================================

import { v4 as uuidv4 } from 'uuid';
import {
    format,
    isToday,
    isTomorrow,
    isPast,
    differenceInDays,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    isWithinInterval,
    parseISO,
    addDays,
} from 'date-fns';
import { tr } from 'date-fns/locale';
import { Task, DeadlineClass, Transaction, Goal, SmartAlert } from './types';

export const generateId = (): string => uuidv4();

export const now = (): string => new Date().toISOString();

export const formatDate = (date: string | null, fmt: string = 'dd MMM yyyy'): string => {
    if (!date) return '-';
    try {
        return format(parseISO(date), fmt, { locale: tr });
    } catch {
        return '-';
    }
};

export const formatDateTime = (date: string | null): string => {
    if (!date) return '-';
    try {
        return format(parseISO(date), 'dd MMM yyyy HH:mm', { locale: tr });
    } catch {
        return '-';
    }
};

export const formatCurrency = (amount: number, currency: string = '₺'): string => {
    return `${amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
};

export const classifyDeadline = (dueDate: string | null): DeadlineClass => {
    if (!dueDate) return 'none';
    try {
        const date = parseISO(dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (isPast(date) && !isToday(date)) return 'overdue';
        if (isToday(date)) return 'today';
        if (isTomorrow(date)) return 'tomorrow';

        const diff = differenceInDays(date, today);
        if (diff <= 3) return 'within3days';
        if (diff <= 7) return 'within7days';
        return 'later';
    } catch {
        return 'none';
    }
};

export const getDeadlineLabel = (dc: DeadlineClass): string => {
    const labels: Record<DeadlineClass, string> = {
        overdue: '⚠️ Gecikmiş',
        today: '📌 Bugün',
        tomorrow: '📅 Yarın',
        within3days: '⏰ 3 gün içinde',
        within7days: '📋 7 gün içinde',
        later: '🗓 Daha sonra',
        none: 'Tarih yok',
    };
    return labels[dc];
};

export const getDeadlineColor = (dc: DeadlineClass): string => {
    const colors: Record<DeadlineClass, string> = {
        overdue: '#ef4444',
        today: '#f59e0b',
        tomorrow: '#3b82f6',
        within3days: '#8b5cf6',
        within7days: '#6366f1',
        later: '#64748b',
        none: '#94a3b8',
    };
    return colors[dc];
};

// Recursive task progress calculation
export const calculateTaskProgress = (task: Task, allTasks: Task[]): number => {
    const children = allTasks.filter(t => t.parentTaskId === task.id && !t.archived);
    if (children.length === 0) {
        return task.progress;
    }
    const totalProgress = children.reduce((sum, child) => {
        return sum + calculateTaskProgress(child, allTasks);
    }, 0);
    return Math.round(totalProgress / children.length);
};

// Get task tree (children)
export const getTaskChildren = (taskId: string, allTasks: Task[]): Task[] => {
    return allTasks.filter(t => t.parentTaskId === taskId && !t.archived);
};

// Get root tasks (no parent)
export const getRootTasks = (tasks: Task[], projectId?: string): Task[] => {
    return tasks.filter(t => {
        const isRoot = !t.parentTaskId && !t.archived;
        if (projectId && projectId !== 'all') return isRoot && t.projectId === projectId;
        return isRoot;
    });
};

// Check if all children are done
export const areAllChildrenDone = (taskId: string, allTasks: Task[]): boolean => {
    const children = allTasks.filter(t => t.parentTaskId === taskId && !t.archived);
    if (children.length === 0) return false;
    return children.every(c => c.status === 'done');
};

// Get tasks for month view
export const getTasksForMonth = (tasks: Task[], year: number, month: number): Task[] => {
    const start = startOfMonth(new Date(year, month));
    const end = endOfMonth(new Date(year, month));
    return tasks.filter(t => {
        if (!t.dueDate || t.archived) return false;
        try {
            const d = parseISO(t.dueDate);
            return isWithinInterval(d, { start, end });
        } catch {
            return false;
        }
    });
};

// Get tasks for current week
export const getTasksForWeek = (tasks: Task[]): Task[] => {
    const start = startOfWeek(new Date(), { locale: tr });
    const end = endOfWeek(new Date(), { locale: tr });
    return tasks.filter(t => {
        if (!t.dueDate || t.archived) return false;
        try {
            const d = parseISO(t.dueDate);
            return isWithinInterval(d, { start, end });
        } catch {
            return false;
        }
    });
};

// Monthly transactions summary
export const getMonthlyTransactions = (
    transactions: Transaction[],
    year: number,
    month: number
): { income: number; expense: number; net: number } => {
    const start = startOfMonth(new Date(year, month));
    const end = endOfMonth(new Date(year, month));

    let income = 0;
    let expense = 0;

    transactions.forEach(t => {
        try {
            const d = parseISO(t.date);
            if (isWithinInterval(d, { start, end })) {
                if (t.type === 'income') income += t.amount;
                else expense += t.amount;
            }
        } catch { /* skip */ }
    });

    return { income, expense, net: income - expense };
};

// Average monthly net savings (last 3 months)
export const getAverageNetSavings = (transactions: Transaction[]): number => {
    const now = new Date();
    let totalNet = 0;
    let monthsWithData = 0;

    for (let i = 1; i <= 3; i++) {
        const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const summary = getMonthlyTransactions(transactions, targetDate.getFullYear(), targetDate.getMonth());
        if (summary.income > 0 || summary.expense > 0) {
            totalNet += summary.net;
            monthsWithData++;
        }
    }

    return monthsWithData > 0 ? totalNet / monthsWithData : 0;
};

// Estimate months to goal
export const estimateMonthsToGoal = (
    goal: Goal,
    transactions: Transaction[]
): number | null => {
    const remaining = goal.targetAmount - goal.currentSaved;
    if (remaining <= 0) return 0;

    if (goal.monthlyPlanAmount && goal.monthlyPlanAmount > 0) {
        return Math.ceil(remaining / goal.monthlyPlanAmount);
    }

    const avgNet = getAverageNetSavings(transactions);
    if (avgNet <= 0) return null; // Can't estimate
    return Math.ceil(remaining / avgNet);
};

// Generate smart alerts
export const generateSmartAlerts = (
    tasks: Task[],
    transactions: Transaction[],
    goals: Goal[]
): SmartAlert[] => {
    const alerts: SmartAlert[] = [];

    // Tasks with approaching deadlines
    const urgentTasks = tasks.filter(t => {
        if (t.archived || t.status === 'done') return false;
        const dc = classifyDeadline(t.dueDate);
        return dc === 'overdue' || dc === 'today' || dc === 'tomorrow' || dc === 'within3days';
    });

    urgentTasks.slice(0, 5).forEach(t => {
        const dc = classifyDeadline(t.dueDate);
        const severity = dc === 'overdue' ? 'danger' : dc === 'today' ? 'warning' : 'info';
        alerts.push({
            id: `task-${t.id}`,
            type: 'deadline',
            icon: dc === 'overdue' ? '🚨' : '⏰',
            message: `"${t.title}" ${getDeadlineLabel(dc).toLowerCase()}`,
            severity,
        });
    });

    // Goal estimates
    goals.filter(g => !g.completed).forEach(g => {
        const remaining = g.targetAmount - g.currentSaved;
        if (remaining > 0) {
            const months = estimateMonthsToGoal(g, transactions);
            const msg = months !== null
                ? `"${g.name}" hedefi için ${formatCurrency(remaining)} kaldı. Bu hızla ~${months} ayda ulaşılır.`
                : `"${g.name}" hedefi için ${formatCurrency(remaining)} kaldı. Tasarruf oranını artırmalısın!`;
            alerts.push({
                id: `goal-${g.id}`,
                type: 'goal',
                icon: '🎯',
                message: msg,
                severity: months === null ? 'warning' : 'info',
            });
        }
    });

    return alerts;
};

// Get category-wise expense distribution
export const getCategoryExpenses = (
    transactions: Transaction[],
    year: number,
    month: number
): { category: string; amount: number }[] => {
    const start = startOfMonth(new Date(year, month));
    const end = endOfMonth(new Date(year, month));
    const categoryMap: Record<string, number> = {};

    transactions.forEach(t => {
        if (t.type !== 'expense') return;
        try {
            const d = parseISO(t.date);
            if (isWithinInterval(d, { start, end })) {
                categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
            }
        } catch { /* skip */ }
    });

    return Object.entries(categoryMap)
        .map(([category, amount]) => ({ category, amount }))
        .sort((a, b) => b.amount - a.amount);
};

// Weekly task completion trend (last 7 days)
export const getWeeklyTaskTrend = (tasks: Task[]): { day: string; completed: number; total: number }[] => {
    const result: { day: string; completed: number; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
        const date = addDays(new Date(), -i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const dayLabel = format(date, 'EEE', { locale: tr });

        const dayTasks = tasks.filter(t => {
            if (!t.dueDate || t.archived) return false;
            return t.dueDate.startsWith(dateStr);
        });

        result.push({
            day: dayLabel,
            completed: dayTasks.filter(t => t.status === 'done').length,
            total: dayTasks.length,
        });
    }
    return result;
};

// cn helper
export const cn = (...classes: (string | boolean | undefined | null)[]): string => {
    return classes.filter(Boolean).join(' ');
};
