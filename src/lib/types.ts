// ============================================
// Kişisel Ajanda - Tip Tanımları
// ============================================

export type TaskStatus = 'todo' | 'in-progress' | 'waiting' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'cash' | 'card' | 'transfer';
export type RepeatRule = 'none' | 'daily' | 'weekly' | 'monthly';
export type ViewMode = 'kanban' | 'list' | 'tree' | 'calendar';
export type Theme = 'light' | 'dark';

export interface User {
    id: string;
    name: string;
    email: string;
    settings: UserSettings;
    onboardingDone: boolean;
    createdAt: string;
}

export interface UserSettings {
    theme: Theme;
    monthlyIncomeEstimate: number;
    notificationEnabled: boolean;
    emailNotificationEnabled: boolean;
    currency: string;
    mainGoal: string;
}

export interface Project {
    id: string;
    userId: string;
    name: string;
    color: string;
    description?: string;
    createdAt: string;
    updatedAt: string;
}

export interface Task {
    id: string;
    userId: string;
    projectId: string;
    parentTaskId: string | null;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    startDate: string | null;
    dueDate: string | null;
    estimatedHours: number | null;
    actualHours: number | null;
    progress: number;
    tags: string[];
    repeatRule: RepeatRule;
    dependsOn: string | null;
    orderIndex: number;
    archived: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface Note {
    id: string;
    userId: string;
    title: string;
    content: string;
    pinned: boolean;
    tags: string[];
    importance: 'low' | 'medium' | 'high';
    createdAt: string;
    updatedAt: string;
}

export interface Reminder {
    id: string;
    userId: string;
    title: string;
    description: string;
    datetime: string;
    repeatRule: RepeatRule;
    linkedType: 'task' | 'note' | 'goal' | null;
    linkedId: string | null;
    completed: boolean;
    createdAt: string;
}

export interface Transaction {
    id: string;
    userId: string;
    date: string;
    type: TransactionType;
    category: string;
    amount: number;
    note: string;
    paymentMethod: PaymentMethod;
    repeatRule: RepeatRule;
    createdAt: string;
}

export interface Goal {
    id: string;
    userId: string;
    name: string;
    description: string;
    targetAmount: number;
    currentSaved: number;
    targetDate: string | null;
    monthlyPlanAmount: number | null;
    priority: TaskPriority;
    completed: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface SavingsMovement {
    id: string;
    goalId: string;
    amount: number;
    type: 'add' | 'withdraw';
    note: string;
    date: string;
}

export interface CreditCard {
    id: string;
    userId: string;
    bankName: string; // Banka adı (Garanti, Yapı Kredi, vs.)
    cardName: string; // Kart adı (Bonus, Maximum, vs.)
    cardLastFour: string; // Son 4 hane
    cardLimit: number; // Kart limiti
    currentDebt: number; // Mevcut borç
    minimumPayment: number; // Asgari ödeme tutarı
    statementDate: number; // Ekstre kesim günü (1-31)
    dueDate: number; // Son ödeme günü (1-31)
    interestRate: number; // Aylık faiz oranı (%)
    color: string; // Görsel renk
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreditCardPayment {
    id: string;
    cardId: string;
    amount: number;
    date: string;
    type: 'minimum' | 'full' | 'partial' | 'installment'; // Ödeme tipi
    note: string;
}

export interface Installment {
    id: string;
    cardId: string;
    description: string; // Ne için taksit (telefon, buzdolabı vs.)
    totalAmount: number;
    installmentCount: number; // Toplam taksit sayısı
    paidInstallments: number; // Ödenen taksit sayısı
    monthlyAmount: number; // Aylık taksit tutarı
    startDate: string; // Başlangıç tarihi
    isActive: boolean;
    createdAt: string;
}

// Banka listesi
export const BANKS = [
    { name: 'Garanti BBVA', color: '#00a651' },
    { name: 'Yapı Kredi', color: '#004996' },
    { name: 'İş Bankası', color: '#0066b3' },
    { name: 'Akbank', color: '#e30613' },
    { name: 'QNB Finansbank', color: '#6b1f7c' },
    { name: 'Ziraat Bankası', color: '#e4002b' },
    { name: 'Halkbank', color: '#0055a4' },
    { name: 'Vakıfbank', color: '#0080c9' },
    { name: 'Denizbank', color: '#006bb6' },
    { name: 'TEB', color: '#00a3e0' },
    { name: 'ING', color: '#ff6200' },
    { name: 'HSBC', color: '#db0011' },
    { name: 'Enpara', color: '#ff5a00' },
    { name: 'Papara', color: '#8b5cf6' },
    { name: 'Diğer', color: '#64748b' },
] as const;


// Dashboard types
export interface DashboardSummary {
    totalTasks: number;
    completedTasks: number;
    todayTasks: Task[];
    thisWeekTasks: Task[];
    overdueTasks: Task[];
    overallProgress: number;
    monthIncome: number;
    monthExpense: number;
    netAmount: number;
    totalSavings: number;
    nearestGoal: Goal | null;
    upcomingReminders: Reminder[];
    smartAlerts: SmartAlert[];
}

export interface SmartAlert {
    id: string;
    type: 'deadline' | 'spending' | 'goal' | 'info';
    icon: string;
    message: string;
    severity: 'info' | 'warning' | 'danger';
}

// Deadline classification
export type DeadlineClass = 'overdue' | 'today' | 'tomorrow' | 'within3days' | 'within7days' | 'later' | 'none';

// Filter types
export interface TaskFilter {
    status: TaskStatus | 'all';
    priority: TaskPriority | 'all';
    projectId: string | 'all';
    tag: string | 'all';
    search: string;
    deadlineClass: DeadlineClass | 'all';
}

export interface TransactionFilter {
    type: TransactionType | 'all';
    category: string | 'all';
    dateFrom: string;
    dateTo: string;
    search: string;
}

// Income/Expense categories
export const EXPENSE_CATEGORIES = [
    'Kira', 'Market', 'Ulaşım', 'Eğlence', 'Yemek', 'Sağlık',
    'Eğitim', 'Giyim', 'Faturalar', 'Abonelikler', 'Diğer'
] as const;

export const INCOME_CATEGORIES = [
    'Maaş', 'Freelance', 'Yatırım', 'Hediye', 'İade', 'Diğer'
] as const;

export const TASK_TAGS = [
    'İş', 'Kişisel', 'Okul', 'Sağlık', 'Spor', 'Finans', 'Aile', 'Sosyal'
] as const;

export const STATUS_LABELS: Record<TaskStatus, string> = {
    'todo': 'Yapılacak',
    'in-progress': 'Devam Ediyor',
    'waiting': 'Beklemede',
    'done': 'Tamamlandı'
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
    'low': 'Düşük',
    'medium': 'Orta',
    'high': 'Yüksek'
};

export const STATUS_COLORS: Record<TaskStatus, string> = {
    'todo': '#6366f1',
    'in-progress': '#f59e0b',
    'waiting': '#8b5cf6',
    'done': '#10b981'
};

export const PRIORITY_COLORS: Record<TaskPriority, string> = {
    'low': '#10b981',
    'medium': '#f59e0b',
    'high': '#ef4444'
};
