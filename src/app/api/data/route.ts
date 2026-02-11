import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET: Kullanıcının tüm verilerini getir
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json({ error: 'userId gerekli' }, { status: 400 });
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                settings: true,
                projects: true,
                tasks: { orderBy: { orderIndex: 'asc' } },
                notes: { orderBy: { createdAt: 'desc' } },
                reminders: { orderBy: { datetime: 'asc' } },
                transactions: { orderBy: { date: 'desc' } },
                goals: { orderBy: { createdAt: 'desc' } },
                creditCards: {
                    include: {
                        payments: true,
                        installments: true,
                    }
                },
            },
        });

        if (!user) {
            return NextResponse.json({ exists: false });
        }

        // SavingsMovement'ları ayrıca getir
        const savingsMovements = await prisma.savingsMovement.findMany({
            where: { goal: { userId } },
        });

        // tags JSON string -> array dönüşümü
        const tasks = user.tasks.map(t => ({
            ...t,
            tags: JSON.parse(t.tags || '[]'),
        }));
        const notes = user.notes.map(n => ({
            ...n,
            tags: JSON.parse(n.tags || '[]'),
        }));

        return NextResponse.json({
            exists: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                onboardingDone: user.onboardingDone,
                createdAt: user.createdAt.toISOString(),
                settings: user.settings ? {
                    theme: user.settings.theme,
                    monthlyIncomeEstimate: user.settings.monthlyIncomeEstimate,
                    notificationEnabled: user.settings.notificationEnabled,
                    emailNotificationEnabled: user.settings.emailNotificationEnabled,
                    currency: user.settings.currency,
                    mainGoal: user.settings.mainGoal,
                } : undefined,
            },
            projects: user.projects,
            tasks,
            notes,
            reminders: user.reminders,
            transactions: user.transactions,
            goals: user.goals,
            savingsMovements,
            creditCards: user.creditCards.map(c => ({
                ...c,
                payments: undefined,
                installments: undefined,
            })),
            creditCardPayments: user.creditCards.flatMap(c => c.payments),
            installments: user.creditCards.flatMap(c => c.installments),
        });
    } catch (error) {
        console.error('Data fetch error:', error);
        return NextResponse.json({ error: 'Veri alınamadı' }, { status: 500 });
    }
}

// POST: Kullanıcı verilerini kaydet/güncelle (full sync)
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            user: userData,
            projects,
            tasks,
            notes,
            reminders,
            transactions,
            goals,
            savingsMovements,
            creditCards,
            creditCardPayments,
            installments,
        } = body;

        if (!userData?.id) {
            return NextResponse.json({ error: 'userId gerekli' }, { status: 400 });
        }

        // Transaction ile tüm veriyi atomik olarak kaydet
        await prisma.$transaction(async (tx) => {
            // 1. User upsert
            await tx.user.upsert({
                where: { id: userData.id },
                create: {
                    id: userData.id,
                    email: userData.email || '',
                    name: userData.name || 'Kullanıcı',
                    onboardingDone: userData.onboardingDone ?? false,
                },
                update: {
                    email: userData.email || '',
                    name: userData.name || 'Kullanıcı',
                    onboardingDone: userData.onboardingDone ?? false,
                },
            });

            // 2. UserSettings upsert
            if (userData.settings) {
                const existingSettings = await tx.userSettings.findUnique({
                    where: { userId: userData.id },
                });
                if (existingSettings) {
                    await tx.userSettings.update({
                        where: { userId: userData.id },
                        data: {
                            theme: userData.settings.theme || 'dark',
                            monthlyIncomeEstimate: userData.settings.monthlyIncomeEstimate ?? 0,
                            notificationEnabled: userData.settings.notificationEnabled ?? true,
                            emailNotificationEnabled: userData.settings.emailNotificationEnabled ?? false,
                            currency: userData.settings.currency || '₺',
                            mainGoal: userData.settings.mainGoal || '',
                        },
                    });
                } else {
                    await tx.userSettings.create({
                        data: {
                            userId: userData.id,
                            theme: userData.settings.theme || 'dark',
                            monthlyIncomeEstimate: userData.settings.monthlyIncomeEstimate ?? 0,
                            notificationEnabled: userData.settings.notificationEnabled ?? true,
                            emailNotificationEnabled: userData.settings.emailNotificationEnabled ?? false,
                            currency: userData.settings.currency || '₺',
                            mainGoal: userData.settings.mainGoal || '',
                        },
                    });
                }
            }

            // 3. Eski verileri sil ve yenilerini ekle (sync yaklaşımı)
            // Projects
            await tx.task.deleteMany({ where: { userId: userData.id } });
            await tx.project.deleteMany({ where: { userId: userData.id } });

            if (projects?.length > 0) {
                for (const p of projects) {
                    await tx.project.create({
                        data: {
                            id: p.id,
                            userId: userData.id,
                            name: p.name,
                            color: p.color,
                            description: p.description || '',
                            createdAt: new Date(p.createdAt),
                            updatedAt: new Date(p.updatedAt),
                        },
                    });
                }
            }

            // Tasks
            if (tasks?.length > 0) {
                // İlk geçiş: parentTaskId olmadan ekle
                for (const t of tasks) {
                    await tx.task.create({
                        data: {
                            id: t.id,
                            userId: userData.id,
                            projectId: t.projectId,
                            title: t.title,
                            description: t.description || '',
                            status: t.status || 'todo',
                            priority: t.priority || 'medium',
                            startDate: t.startDate || null,
                            dueDate: t.dueDate || null,
                            estimatedHours: t.estimatedHours ?? null,
                            actualHours: t.actualHours ?? null,
                            progress: t.progress ?? 0,
                            tags: JSON.stringify(t.tags || []),
                            repeatRule: t.repeatRule || 'none',
                            dependsOn: t.dependsOn || null,
                            orderIndex: t.orderIndex ?? 0,
                            archived: t.archived ?? false,
                            createdAt: new Date(t.createdAt),
                            updatedAt: new Date(t.updatedAt),
                        },
                    });
                }
                // İkinci geçiş: parentTaskId güncelle
                for (const t of tasks) {
                    if (t.parentTaskId) {
                        await tx.task.update({
                            where: { id: t.id },
                            data: { parentTaskId: t.parentTaskId },
                        });
                    }
                }
            }

            // Notes
            await tx.note.deleteMany({ where: { userId: userData.id } });
            if (notes?.length > 0) {
                for (const n of notes) {
                    await tx.note.create({
                        data: {
                            id: n.id,
                            userId: userData.id,
                            title: n.title,
                            content: n.content || '',
                            pinned: n.pinned ?? false,
                            tags: JSON.stringify(n.tags || []),
                            importance: n.importance || 'medium',
                            createdAt: new Date(n.createdAt),
                            updatedAt: new Date(n.updatedAt),
                        },
                    });
                }
            }

            // Reminders
            await tx.reminder.deleteMany({ where: { userId: userData.id } });
            if (reminders?.length > 0) {
                for (const r of reminders) {
                    await tx.reminder.create({
                        data: {
                            id: r.id,
                            userId: userData.id,
                            title: r.title,
                            description: r.description || '',
                            datetime: r.datetime,
                            repeatRule: r.repeatRule || 'none',
                            linkedType: r.linkedType || null,
                            linkedId: r.linkedId || null,
                            completed: r.completed ?? false,
                            createdAt: new Date(r.createdAt),
                        },
                    });
                }
            }

            // Transactions
            await tx.transaction.deleteMany({ where: { userId: userData.id } });
            if (transactions?.length > 0) {
                for (const t of transactions) {
                    await tx.transaction.create({
                        data: {
                            id: t.id,
                            userId: userData.id,
                            date: t.date,
                            type: t.type,
                            category: t.category,
                            amount: t.amount,
                            note: t.note || '',
                            paymentMethod: t.paymentMethod,
                            repeatRule: t.repeatRule || 'none',
                            createdAt: new Date(t.createdAt),
                        },
                    });
                }
            }

            // Goals & SavingsMovements
            await tx.savingsMovement.deleteMany({ where: { goal: { userId: userData.id } } });
            await tx.goal.deleteMany({ where: { userId: userData.id } });
            if (goals?.length > 0) {
                for (const g of goals) {
                    await tx.goal.create({
                        data: {
                            id: g.id,
                            userId: userData.id,
                            name: g.name,
                            description: g.description || '',
                            targetAmount: g.targetAmount,
                            currentSaved: g.currentSaved ?? 0,
                            targetDate: g.targetDate || null,
                            monthlyPlanAmount: g.monthlyPlanAmount ?? null,
                            priority: g.priority,
                            completed: g.completed ?? false,
                            createdAt: new Date(g.createdAt),
                            updatedAt: new Date(g.updatedAt),
                        },
                    });
                }
            }
            if (savingsMovements?.length > 0) {
                for (const m of savingsMovements) {
                    await tx.savingsMovement.create({
                        data: {
                            id: m.id,
                            goalId: m.goalId,
                            amount: m.amount,
                            type: m.type,
                            note: m.note || '',
                            date: m.date,
                        },
                    });
                }
            }

            // Credit Cards & Payments & Installments
            await tx.creditCardPayment.deleteMany({ where: { card: { userId: userData.id } } });
            await tx.installment.deleteMany({ where: { card: { userId: userData.id } } });
            await tx.creditCard.deleteMany({ where: { userId: userData.id } });

            if (creditCards?.length > 0) {
                for (const c of creditCards) {
                    await tx.creditCard.create({
                        data: {
                            id: c.id,
                            userId: userData.id,
                            bankName: c.bankName,
                            cardName: c.cardName,
                            cardLastFour: c.cardLastFour,
                            cardLimit: c.cardLimit,
                            currentDebt: c.currentDebt ?? 0,
                            minimumPayment: c.minimumPayment ?? 0,
                            statementDate: c.statementDate,
                            dueDate: c.dueDate,
                            interestRate: c.interestRate,
                            color: c.color,
                            isActive: c.isActive ?? true,
                            createdAt: new Date(c.createdAt),
                            updatedAt: new Date(c.updatedAt),
                        },
                    });
                }
            }
            if (creditCardPayments?.length > 0) {
                for (const p of creditCardPayments) {
                    await tx.creditCardPayment.create({
                        data: {
                            id: p.id,
                            cardId: p.cardId,
                            amount: p.amount,
                            date: p.date,
                            type: p.type,
                            note: p.note || '',
                        },
                    });
                }
            }
            if (installments?.length > 0) {
                for (const i of installments) {
                    await tx.installment.create({
                        data: {
                            id: i.id,
                            cardId: i.cardId,
                            description: i.description,
                            totalAmount: i.totalAmount,
                            installmentCount: i.installmentCount,
                            paidInstallments: i.paidInstallments ?? 0,
                            monthlyAmount: i.monthlyAmount,
                            startDate: i.startDate,
                            isActive: i.isActive ?? true,
                            createdAt: new Date(i.createdAt),
                        },
                    });
                }
            }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Data sync error:', error);
        return NextResponse.json({ error: 'Veri kaydedilemedi', details: String(error) }, { status: 500 });
    }
}
