// ============================================
// Kişisel Ajanda - Seed Data
// ============================================

import { generateId, now } from './utils';
import { Project, Task, Note, Reminder, Transaction, Goal, User, SavingsMovement } from './types';

const userId = 'user-1';

export const seedUser: User = {
    id: userId,
    name: 'Batuhan Özdemir',
    email: 'batuhan.ozdemir@email.com',
    settings: {
        theme: 'dark',
        monthlyIncomeEstimate: 15000,
        notificationEnabled: true,
        emailNotificationEnabled: false,
        currency: '₺',
        mainGoal: 'Daha verimli olmak ve finansal hedeflerime ulaşmak',
    },
    onboardingDone: true,
    createdAt: now(),
};

const projWork = generateId();
const projPersonal = generateId();
const projSchool = generateId();

export const seedProjects: Project[] = [
    { id: projWork, userId, name: 'İş Projeleri', color: '#6366f1', description: 'İş ile ilgili tüm görevler', createdAt: now(), updatedAt: now() },
    { id: projPersonal, userId, name: 'Kişisel', color: '#10b981', description: 'Kişisel görevler ve hedefler', createdAt: now(), updatedAt: now() },
    { id: projSchool, userId, name: 'Eğitim', color: '#f59e0b', description: 'Okul ve eğitim görevleri', createdAt: now(), updatedAt: now() },
];

const task1 = generateId();
const task1a = generateId();
const task1b = generateId();
const task2 = generateId();
const task2a = generateId();
const task3 = generateId();
const task4 = generateId();
const task5 = generateId();
const task6 = generateId();
const task7 = generateId();
const task8 = generateId();

const today = new Date();
const todayStr = today.toISOString().split('T')[0];
const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
const tomorrowStr = tomorrow.toISOString().split('T')[0];
const in3days = new Date(today); in3days.setDate(today.getDate() + 3);
const in3Str = in3days.toISOString().split('T')[0];
const in7days = new Date(today); in7days.setDate(today.getDate() + 7);
const in7Str = in7days.toISOString().split('T')[0];
const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
const yesterdayStr = yesterday.toISOString().split('T')[0];
const in14days = new Date(today); in14days.setDate(today.getDate() + 14);
const in14Str = in14days.toISOString().split('T')[0];

export const seedTasks: Task[] = [
    // Parent task with children
    {
        id: task1, userId, projectId: projWork, parentTaskId: null,
        title: 'Web Sitesi Yeniden Tasarımı', description: 'Şirket web sitesini modern bir tasarımla yeniden oluştur',
        status: 'in-progress', priority: 'high',
        startDate: todayStr, dueDate: in7Str,
        estimatedHours: 40, actualHours: 15,
        progress: 0, tags: ['İş'], repeatRule: 'none',
        dependsOn: null, orderIndex: 0, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: task1a, userId, projectId: projWork, parentTaskId: task1,
        title: 'UI/UX Tasarımı', description: 'Figma ile prototip hazırla',
        status: 'done', priority: 'high',
        startDate: todayStr, dueDate: in3Str,
        estimatedHours: 10, actualHours: 12,
        progress: 100, tags: ['İş'], repeatRule: 'none',
        dependsOn: null, orderIndex: 0, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: task1b, userId, projectId: projWork, parentTaskId: task1,
        title: 'Frontend Geliştirme', description: 'React ile geliştirme yap',
        status: 'in-progress', priority: 'high',
        startDate: in3Str, dueDate: in7Str,
        estimatedHours: 20, actualHours: 5,
        progress: 30, tags: ['İş'], repeatRule: 'none',
        dependsOn: task1a, orderIndex: 1, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    // Independent tasks
    {
        id: task2, userId, projectId: projPersonal, parentTaskId: null,
        title: 'Spor Programı Başlat', description: 'Haftada 3 gün düzenli spor yap',
        status: 'todo', priority: 'medium',
        startDate: tomorrowStr, dueDate: in14Str,
        estimatedHours: null, actualHours: null,
        progress: 0, tags: ['Sağlık', 'Kişisel'], repeatRule: 'weekly',
        dependsOn: null, orderIndex: 0, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: task2a, userId, projectId: projPersonal, parentTaskId: task2,
        title: 'Spor salonu araştır', description: 'Yakınlardaki salonları karşılaştır',
        status: 'done', priority: 'medium',
        startDate: todayStr, dueDate: todayStr,
        estimatedHours: 1, actualHours: null,
        progress: 100, tags: ['Sağlık'], repeatRule: 'none',
        dependsOn: null, orderIndex: 0, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: task3, userId, projectId: projWork, parentTaskId: null,
        title: 'Müşteri Toplantısı Hazırlığı', description: 'Sunum ve dökümanları hazırla',
        status: 'todo', priority: 'high',
        startDate: todayStr, dueDate: tomorrowStr,
        estimatedHours: 3, actualHours: null,
        progress: 0, tags: ['İş'], repeatRule: 'none',
        dependsOn: null, orderIndex: 1, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: task4, userId, projectId: projSchool, parentTaskId: null,
        title: 'Dönem Ödevi: Araştırma Raporu', description: 'Literatür taraması ve rapor yazımı',
        status: 'in-progress', priority: 'high',
        startDate: yesterdayStr, dueDate: in3Str,
        estimatedHours: 15, actualHours: 5,
        progress: 35, tags: ['Okul'], repeatRule: 'none',
        dependsOn: null, orderIndex: 0, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: task5, userId, projectId: projPersonal, parentTaskId: null,
        title: 'Kitap Oku: Atomik Alışkanlıklar', description: 'Her gün 30 dakika oku',
        status: 'in-progress', priority: 'low',
        startDate: yesterdayStr, dueDate: in14Str,
        estimatedHours: 10, actualHours: 3,
        progress: 45, tags: ['Kişisel'], repeatRule: 'daily',
        dependsOn: null, orderIndex: 1, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: task6, userId, projectId: projWork, parentTaskId: null,
        title: 'Aylık Rapor Hazırlığı', description: 'Performans raporunu hazırla',
        status: 'waiting', priority: 'medium',
        startDate: null, dueDate: yesterdayStr,
        estimatedHours: 4, actualHours: null,
        progress: 0, tags: ['İş'], repeatRule: 'monthly',
        dependsOn: null, orderIndex: 2, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: task7, userId, projectId: projPersonal, parentTaskId: null,
        title: 'Ev Temizliği', description: 'Haftalık genel temizlik',
        status: 'todo', priority: 'low',
        startDate: todayStr, dueDate: todayStr,
        estimatedHours: 2, actualHours: null,
        progress: 0, tags: ['Kişisel'], repeatRule: 'weekly',
        dependsOn: null, orderIndex: 2, archived: false,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: task8, userId, projectId: projSchool, parentTaskId: null,
        title: 'Sınav Çalışması', description: 'Final sınavlarına hazırlık',
        status: 'todo', priority: 'high',
        startDate: tomorrowStr, dueDate: in7Str,
        estimatedHours: 20, actualHours: null,
        progress: 0, tags: ['Okul'], repeatRule: 'none',
        dependsOn: null, orderIndex: 1, archived: false,
        createdAt: now(), updatedAt: now(),
    },
];

export const seedNotes: Note[] = [
    {
        id: generateId(), userId,
        title: 'Haftalık Hedefler',
        content: '1. Proje sunumunu bitir\n2. Yeni teknolojileri araştır\n3. Spor programına başla\n4. Kitap okumayı sürdür',
        pinned: true, tags: ['Kişisel'], importance: 'high',
        createdAt: now(), updatedAt: now(),
    },
    {
        id: generateId(), userId,
        title: 'Toplantı Notları - Pazarlama',
        content: 'Yeni kampanya stratejisi belirlendi.\n- Sosyal medya odaklı\n- Influencer işbirlikleri\n- Q2 lansmanı hedefleniyor',
        pinned: false, tags: ['İş'], importance: 'medium',
        createdAt: now(), updatedAt: now(),
    },
    {
        id: generateId(), userId,
        title: 'Alışveriş Listesi',
        content: '- Süt\n- Ekmek\n- Meyve\n- Temizlik malzemesi\n- Vitamin takviyeleri',
        pinned: false, tags: ['Kişisel'], importance: 'low',
        createdAt: now(), updatedAt: now(),
    },
    {
        id: generateId(), userId,
        title: 'Kitap Önerileri',
        content: '1. Atomik Alışkanlıklar - James Clear\n2. Derin Çalışma - Cal Newport\n3. Düşünce Tuzakları - Morgan Housel\n4. Sapiens - Yuval Harari',
        pinned: true, tags: ['Kişisel'], importance: 'medium',
        createdAt: now(), updatedAt: now(),
    },
];

export const seedReminders: Reminder[] = [
    {
        id: generateId(), userId,
        title: 'Müşteri Toplantısı',
        description: 'Online toplantı - Zoom linki e-postada',
        datetime: `${tomorrowStr}T10:00:00`,
        repeatRule: 'none', linkedType: 'task', linkedId: task3,
        completed: false, createdAt: now(),
    },
    {
        id: generateId(), userId,
        title: 'İlaç Al',
        description: 'Vitamin D takviyesi',
        datetime: `${todayStr}T09:00:00`,
        repeatRule: 'daily', linkedType: null, linkedId: null,
        completed: false, createdAt: now(),
    },
    {
        id: generateId(), userId,
        title: 'Fatura Ödeme',
        description: 'Elektrik ve internet faturaları',
        datetime: `${in3Str}T12:00:00`,
        repeatRule: 'monthly', linkedType: null, linkedId: null,
        completed: false, createdAt: now(),
    },
    {
        id: generateId(), userId,
        title: 'Dönem Ödevi Teslimi',
        description: 'Araştırma raporunu sisteme yükle',
        datetime: `${in3Str}T23:59:00`,
        repeatRule: 'none', linkedType: 'task', linkedId: task4,
        completed: false, createdAt: now(),
    },
];

// Generate some past transactions
function generatePastTransactions(): Transaction[] {
    const txns: Transaction[] = [];
    const months = [0, 1, 2]; // current, last, 2 months ago

    months.forEach((monthOffset) => {
        const d = new Date();
        d.setMonth(d.getMonth() - monthOffset);
        const y = d.getFullYear();
        const m = d.getMonth();

        // Income
        txns.push({
            id: generateId(), userId,
            date: new Date(y, m, 1).toISOString().split('T')[0],
            type: 'income', category: 'Maaş',
            amount: 15000 + Math.floor(Math.random() * 2000),
            note: 'Aylık maaş', paymentMethod: 'transfer',
            repeatRule: 'monthly', createdAt: now(),
        });

        if (Math.random() > 0.5) {
            txns.push({
                id: generateId(), userId,
                date: new Date(y, m, 15).toISOString().split('T')[0],
                type: 'income', category: 'Freelance',
                amount: 2000 + Math.floor(Math.random() * 3000),
                note: 'Freelance proje ödemesi', paymentMethod: 'transfer',
                repeatRule: 'none', createdAt: now(),
            });
        }

        // Expenses
        const expenses = [
            { cat: 'Kira', amount: 5000, day: 1 },
            { cat: 'Market', amount: 1500 + Math.floor(Math.random() * 1000), day: 5 },
            { cat: 'Market', amount: 800 + Math.floor(Math.random() * 500), day: 20 },
            { cat: 'Ulaşım', amount: 400 + Math.floor(Math.random() * 200), day: 3 },
            { cat: 'Faturalar', amount: 600 + Math.floor(Math.random() * 300), day: 10 },
            { cat: 'Eğlence', amount: 300 + Math.floor(Math.random() * 500), day: 12 },
            { cat: 'Yemek', amount: 500 + Math.floor(Math.random() * 400), day: 8 },
            { cat: 'Abonelikler', amount: 200, day: 1 },
        ];

        expenses.forEach(e => {
            txns.push({
                id: generateId(), userId,
                date: new Date(y, m, Math.min(e.day, 28)).toISOString().split('T')[0],
                type: 'expense', category: e.cat,
                amount: e.amount,
                note: '', paymentMethod: Math.random() > 0.5 ? 'card' : 'cash',
                repeatRule: 'none', createdAt: now(),
            });
        });
    });

    return txns;
}

export const seedTransactions: Transaction[] = generatePastTransactions();

const goal1 = generateId();
const goal2 = generateId();

export const seedGoals: Goal[] = [
    {
        id: goal1, userId,
        name: 'Yeni Laptop', description: 'MacBook Pro 14" alımı',
        targetAmount: 45000, currentSaved: 12000,
        targetDate: new Date(today.getFullYear(), today.getMonth() + 6, 1).toISOString().split('T')[0],
        monthlyPlanAmount: 5000, priority: 'high',
        completed: false, createdAt: now(), updatedAt: now(),
    },
    {
        id: goal2, userId,
        name: 'Tatil Fonu', description: 'Yaz tatili için birikim',
        targetAmount: 20000, currentSaved: 7500,
        targetDate: new Date(today.getFullYear(), 6, 1).toISOString().split('T')[0],
        monthlyPlanAmount: 3000, priority: 'medium',
        completed: false, createdAt: now(), updatedAt: now(),
    },
    {
        id: generateId(), userId,
        name: 'Acil Durum Fonu', description: '6 aylık gider karşılığı',
        targetAmount: 60000, currentSaved: 25000,
        targetDate: null,
        monthlyPlanAmount: null, priority: 'high',
        completed: false, createdAt: now(), updatedAt: now(),
    },
];

export const seedSavingsMovements: SavingsMovement[] = [
    { id: generateId(), goalId: goal1, amount: 5000, type: 'add', note: 'Maaştan', date: new Date(today.getFullYear(), today.getMonth() - 1, 5).toISOString().split('T')[0] },
    { id: generateId(), goalId: goal1, amount: 7000, type: 'add', note: 'Freelance geliri', date: new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0] },
    { id: generateId(), goalId: goal2, amount: 3000, type: 'add', note: 'Maaştan', date: new Date(today.getFullYear(), today.getMonth() - 1, 5).toISOString().split('T')[0] },
    { id: generateId(), goalId: goal2, amount: 4500, type: 'add', note: 'Ek gelir', date: new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0] },
];

import { CreditCard, CreditCardPayment, Installment } from './types';

const card1 = generateId();
const card2 = generateId();
const card3 = generateId();

export const seedCreditCards: CreditCard[] = [
    {
        id: card1, userId,
        bankName: 'Garanti BBVA',
        cardName: 'Bonus Card',
        cardLastFour: '4521',
        cardLimit: 25000,
        currentDebt: 8750,
        minimumPayment: 875,
        statementDate: 15,
        dueDate: 5,
        interestRate: 4.42,
        color: '#00a651',
        isActive: true,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: card2, userId,
        bankName: 'Yapı Kredi',
        cardName: 'World Card',
        cardLastFour: '7832',
        cardLimit: 40000,
        currentDebt: 15200,
        minimumPayment: 1520,
        statementDate: 20,
        dueDate: 10,
        interestRate: 4.25,
        color: '#004996',
        isActive: true,
        createdAt: now(), updatedAt: now(),
    },
    {
        id: card3, userId,
        bankName: 'Akbank',
        cardName: 'Axess',
        cardLastFour: '1094',
        cardLimit: 15000,
        currentDebt: 3400,
        minimumPayment: 340,
        statementDate: 25,
        dueDate: 15,
        interestRate: 4.50,
        color: '#e30613',
        isActive: true,
        createdAt: now(), updatedAt: now(),
    },
];

const inst1 = generateId();
const inst2 = generateId();
const inst3 = generateId();

export const seedInstallments: Installment[] = [
    {
        id: inst1,
        cardId: card1,
        description: 'iPhone 15 Pro',
        totalAmount: 65000,
        installmentCount: 12,
        paidInstallments: 4,
        monthlyAmount: 5416.67,
        startDate: new Date(today.getFullYear(), today.getMonth() - 4, 1).toISOString().split('T')[0],
        isActive: true,
        createdAt: now(),
    },
    {
        id: inst2,
        cardId: card2,
        description: 'Buzdolabı',
        totalAmount: 28000,
        installmentCount: 9,
        paidInstallments: 2,
        monthlyAmount: 3111.11,
        startDate: new Date(today.getFullYear(), today.getMonth() - 2, 1).toISOString().split('T')[0],
        isActive: true,
        createdAt: now(),
    },
    {
        id: inst3,
        cardId: card2,
        description: 'Uçak Bileti',
        totalAmount: 12000,
        installmentCount: 6,
        paidInstallments: 5,
        monthlyAmount: 2000,
        startDate: new Date(today.getFullYear(), today.getMonth() - 5, 1).toISOString().split('T')[0],
        isActive: true,
        createdAt: now(),
    },
];

export const seedCreditCardPayments: CreditCardPayment[] = [
    { id: generateId(), cardId: card1, amount: 2500, date: new Date(today.getFullYear(), today.getMonth() - 1, 5).toISOString().split('T')[0], type: 'partial', note: 'Kısmi ödeme' },
    { id: generateId(), cardId: card1, amount: 875, date: new Date(today.getFullYear(), today.getMonth(), 5).toISOString().split('T')[0], type: 'minimum', note: 'Asgari ödeme' },
    { id: generateId(), cardId: card2, amount: 5000, date: new Date(today.getFullYear(), today.getMonth() - 1, 10).toISOString().split('T')[0], type: 'partial', note: 'Kısmi ödeme' },
    { id: generateId(), cardId: card3, amount: 1500, date: new Date(today.getFullYear(), today.getMonth() - 1, 15).toISOString().split('T')[0], type: 'partial', note: 'Ödeme' },
];
