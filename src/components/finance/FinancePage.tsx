'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { Transaction, TransactionType, PaymentMethod, RepeatRule, EXPENSE_CATEGORIES, INCOME_CATEGORIES, CreditCard, CreditCardPayment, Installment, BANKS } from '@/lib/types';
import {
    formatCurrency, formatDate, getMonthlyTransactions,
    getCategoryExpenses, getAverageNetSavings
} from '@/lib/utils';
import Modal from '@/components/ui/Modal';
import {
    Plus, Search, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight,
    Wallet, Trash2, Edit2, CreditCard as CreditCardIcon, Banknote, ArrowLeftRight,
    Calendar, AlertTriangle, CheckCircle, Clock, DollarSign, Percent, Building2, ShoppingBag
} from 'lucide-react';
import {
    XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, AreaChart, Area, CartesianGrid, Legend
} from 'recharts';

interface FinancePageProps {
    openModal: string | null;
    setOpenModal: (m: string | null) => void;
}

type FinanceTab = 'transactions' | 'cards';

export default function FinancePage({ openModal, setOpenModal }: FinancePageProps) {
    const { state, addTransaction, addCreditCard, addCardPayment, addInstallment, dispatch } = useApp();
    const { transactions, creditCards, creditCardPayments, installments } = state;

    const [activeTab, setActiveTab] = useState<FinanceTab>('transactions');
    const [filterType, setFilterType] = useState<TransactionType | 'all'>('all');
    const [searchQ, setSearchQ] = useState('');
    const [editTxn, setEditTxn] = useState<Transaction | null>(null);
    const [editCard, setEditCard] = useState<CreditCard | null>(null);
    const [paymentCard, setPaymentCard] = useState<CreditCard | null>(null);
    const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null);

    // Transaction Form state
    const [formType, setFormType] = useState<TransactionType>('expense');
    const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
    const [formCategory, setFormCategory] = useState('');
    const [formAmount, setFormAmount] = useState('');
    const [formNote, setFormNote] = useState('');
    const [formPayment, setFormPayment] = useState<PaymentMethod>('card');
    const [formRepeat, setFormRepeat] = useState<RepeatRule>('none');

    // Credit Card Form state
    const [cardBank, setCardBank] = useState('');
    const [cardName, setCardName] = useState('');
    const [cardLastFour, setCardLastFour] = useState('');
    const [cardLimit, setCardLimit] = useState('');
    const [cardDebt, setCardDebt] = useState('');
    const [cardMinPayment, setCardMinPayment] = useState('');
    const [cardStatementDate, setCardStatementDate] = useState('15');
    const [cardDueDate, setCardDueDate] = useState('5');
    const [cardInterestRate, setCardInterestRate] = useState('4.42');

    // Payment Form state
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
    const [paymentNote, setPaymentNote] = useState('');
    const [paymentType, setPaymentType] = useState<'minimum' | 'full' | 'partial'>('partial');

    // Installment Form state
    const [instDescription, setInstDescription] = useState('');
    const [instTotalAmount, setInstTotalAmount] = useState('');
    const [instCount, setInstCount] = useState('12');
    const [instStartDate, setInstStartDate] = useState(new Date().toISOString().split('T')[0]);

    const today = new Date();

    // Stats
    const currentMonth = useMemo(() =>
        getMonthlyTransactions(transactions, today.getFullYear(), today.getMonth()),
        [transactions, today]
    );

    const prevMonth = useMemo(() =>
        getMonthlyTransactions(transactions, today.getFullYear(), today.getMonth() - 1),
        [transactions, today]
    );

    const categoryExpenses = useMemo(() =>
        getCategoryExpenses(transactions, today.getFullYear(), today.getMonth()),
        [transactions, today]
    );

    const avgSavings = useMemo(() => getAverageNetSavings(transactions), [transactions]);

    // Credit Card stats
    const cardStats = useMemo(() => {
        const activeCards = creditCards.filter(c => c.isActive);
        const totalDebt = activeCards.reduce((sum, c) => sum + c.currentDebt, 0);
        const totalLimit = activeCards.reduce((sum, c) => sum + c.cardLimit, 0);
        const totalMinPayment = activeCards.reduce((sum, c) => sum + c.minimumPayment, 0);
        const utilizationRate = totalLimit > 0 ? (totalDebt / totalLimit) * 100 : 0;

        // Upcoming due dates
        const upcomingDue = activeCards
            .filter(c => c.currentDebt > 0)
            .map(c => {
                const dueDay = c.dueDate;
                const currentDay = today.getDate();
                let daysUntilDue = dueDay - currentDay;
                if (daysUntilDue < 0) daysUntilDue += 30; // Next month
                return { card: c, daysUntilDue };
            })
            .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

        return { totalDebt, totalLimit, totalMinPayment, utilizationRate, upcomingDue, cardCount: activeCards.length };
    }, [creditCards, today]);

    // Active installments per card
    const getCardInstallments = (cardId: string) => {
        return installments.filter(i => i.cardId === cardId && i.isActive && i.paidInstallments < i.installmentCount);
    };

    // Total monthly installment amount per card
    const getMonthlyInstallmentTotal = (cardId: string) => {
        return getCardInstallments(cardId).reduce((sum, i) => sum + i.monthlyAmount, 0);
    };

    // Monthly trend (last 6 months)
    const monthlyTrend = useMemo(() => {
        const data = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const summary = getMonthlyTransactions(transactions, d.getFullYear(), d.getMonth());
            const monthNames = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
            data.push({
                month: monthNames[d.getMonth()],
                gelir: summary.income,
                gider: summary.expense,
                net: summary.net,
            });
        }
        return data;
    }, [transactions, today]);

    // Filtered transactions
    const filteredTransactions = useMemo(() => {
        let filtered = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        if (filterType !== 'all') filtered = filtered.filter(t => t.type === filterType);
        if (searchQ) {
            const q = searchQ.toLowerCase();
            filtered = filtered.filter(t =>
                t.category.toLowerCase().includes(q) || t.note.toLowerCase().includes(q)
            );
        }
        return filtered;
    }, [transactions, filterType, searchQ]);

    const openTxnForm = (txn?: Transaction) => {
        if (txn) {
            setEditTxn(txn);
            setFormType(txn.type);
            setFormDate(txn.date);
            setFormCategory(txn.category);
            setFormAmount(txn.amount.toString());
            setFormNote(txn.note);
            setFormPayment(txn.paymentMethod);
            setFormRepeat(txn.repeatRule);
        } else {
            setEditTxn(null);
            setFormType('expense');
            setFormDate(new Date().toISOString().split('T')[0]);
            setFormCategory('');
            setFormAmount('');
            setFormNote('');
            setFormPayment('card');
            setFormRepeat('none');
        }
        setOpenModal('transaction');
    };

    const openCardForm = (card?: CreditCard) => {
        if (card) {
            setEditCard(card);
            setCardBank(card.bankName);
            setCardName(card.cardName);
            setCardLastFour(card.cardLastFour);
            setCardLimit(card.cardLimit.toString());
            setCardDebt(card.currentDebt.toString());
            setCardMinPayment(card.minimumPayment.toString());
            setCardStatementDate(card.statementDate.toString());
            setCardDueDate(card.dueDate.toString());
            setCardInterestRate(card.interestRate.toString());
        } else {
            setEditCard(null);
            setCardBank('');
            setCardName('');
            setCardLastFour('');
            setCardLimit('');
            setCardDebt('0');
            setCardMinPayment('');
            setCardStatementDate('15');
            setCardDueDate('5');
            setCardInterestRate('4.42');
        }
        setOpenModal('card');
    };

    const openPaymentForm = (card: CreditCard) => {
        setPaymentCard(card);
        setPaymentAmount('');
        setPaymentDate(new Date().toISOString().split('T')[0]);
        setPaymentNote('');
        setPaymentType('partial');
        setOpenModal('cardPayment');
    };

    const openInstallmentForm = (card: CreditCard) => {
        setSelectedCard(card);
        setInstDescription('');
        setInstTotalAmount('');
        setInstCount('12');
        setInstStartDate(new Date().toISOString().split('T')[0]);
        setOpenModal('installment');
    };

    const handleTxnSubmit = () => {
        if (!formCategory || !formAmount) return;

        const data = {
            userId: state.user.id,
            date: formDate,
            type: formType,
            category: formCategory,
            amount: parseFloat(formAmount),
            note: formNote,
            paymentMethod: formPayment,
            repeatRule: formRepeat,
        };

        if (editTxn) {
            dispatch({ type: 'UPDATE_TRANSACTION', payload: { id: editTxn.id, data } });
        } else {
            addTransaction(data);
        }
        setOpenModal(null);
        setEditTxn(null);
    };

    const handleCardSubmit = () => {
        if (!cardBank || !cardName || !cardLimit) return;

        const bankInfo = BANKS.find(b => b.name === cardBank);
        const data = {
            userId: state.user.id,
            bankName: cardBank,
            cardName: cardName,
            cardLastFour: cardLastFour || '0000',
            cardLimit: parseFloat(cardLimit),
            currentDebt: parseFloat(cardDebt) || 0,
            minimumPayment: parseFloat(cardMinPayment) || parseFloat(cardLimit) * 0.1,
            statementDate: parseInt(cardStatementDate),
            dueDate: parseInt(cardDueDate),
            interestRate: parseFloat(cardInterestRate),
            color: bankInfo?.color || '#64748b',
            isActive: true,
        };

        if (editCard) {
            dispatch({ type: 'UPDATE_CREDIT_CARD', payload: { id: editCard.id, data } });
        } else {
            addCreditCard(data);
        }
        setOpenModal(null);
        setEditCard(null);
    };

    const handlePaymentSubmit = () => {
        if (!paymentCard || !paymentAmount) return;

        addCardPayment({
            cardId: paymentCard.id,
            amount: parseFloat(paymentAmount),
            date: paymentDate,
            type: paymentType,
            note: paymentNote,
        });
        setOpenModal(null);
        setPaymentCard(null);
    };

    const handleInstallmentSubmit = () => {
        if (!selectedCard || !instDescription || !instTotalAmount || !instCount) return;

        const total = parseFloat(instTotalAmount);
        const count = parseInt(instCount);
        const monthly = total / count;

        addInstallment({
            cardId: selectedCard.id,
            description: instDescription,
            totalAmount: total,
            installmentCount: count,
            paidInstallments: 0,
            monthlyAmount: monthly,
            startDate: instStartDate,
            isActive: true,
        });
        setOpenModal(null);
        setSelectedCard(null);
    };

    const categories = formType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

    const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#14b8a6'];

    const paymentIcons: Record<PaymentMethod, React.ReactNode> = {
        cash: <Banknote size={16} />,
        card: <CreditCardIcon size={16} />,
        transfer: <ArrowLeftRight size={16} />,
    };

    return (
        <div>
            {/* Summary Cards */}
            <div className="summary-grid">
                <div className="summary-card green">
                    <div className="card-icon"><TrendingUp size={22} /></div>
                    <div className="card-label">Bu Ay Gelir</div>
                    <div className="card-value">{formatCurrency(currentMonth.income)}</div>
                    <div className="card-change" style={{ color: currentMonth.income >= prevMonth.income ? '#10b981' : '#ef4444' }}>
                        {currentMonth.income >= prevMonth.income ? <ArrowUpRight size={12} style={{ display: 'inline' }} /> : <ArrowDownRight size={12} style={{ display: 'inline' }} />}
                        {' '}Önceki ay: {formatCurrency(prevMonth.income)}
                    </div>
                </div>

                <div className="summary-card red">
                    <div className="card-icon"><TrendingDown size={22} /></div>
                    <div className="card-label">Bu Ay Gider</div>
                    <div className="card-value">{formatCurrency(currentMonth.expense)}</div>
                    <div className="card-change" style={{ color: currentMonth.expense <= prevMonth.expense ? '#10b981' : '#ef4444' }}>
                        {currentMonth.expense <= prevMonth.expense ? <ArrowDownRight size={12} style={{ display: 'inline' }} /> : <ArrowUpRight size={12} style={{ display: 'inline' }} />}
                        {' '}Önceki ay: {formatCurrency(prevMonth.expense)}
                    </div>
                </div>

                <div className="summary-card blue">
                    <div className="card-icon"><Wallet size={22} /></div>
                    <div className="card-label">Net Durum</div>
                    <div className="card-value" style={{ color: currentMonth.net >= 0 ? '#10b981' : '#ef4444' }}>
                        {currentMonth.net >= 0 ? '+' : ''}{formatCurrency(currentMonth.net)}
                    </div>
                    <div className="card-change" style={{ color: 'var(--text-tertiary)' }}>
                        Ort. tasarruf: {formatCurrency(avgSavings)}/ay
                    </div>
                </div>

                <div className="summary-card orange">
                    <div className="card-icon"><CreditCardIcon size={22} /></div>
                    <div className="card-label">Kredi Kartı Borcu</div>
                    <div className="card-value">{formatCurrency(cardStats.totalDebt)}</div>
                    <div className="card-change" style={{ color: cardStats.utilizationRate > 70 ? '#ef4444' : 'var(--text-tertiary)' }}>
                        Kullanım: %{cardStats.utilizationRate.toFixed(0)} • {cardStats.cardCount} kart
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
                <button
                    className={`btn ${activeTab === 'transactions' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('transactions')}
                >
                    <Wallet size={16} /> İşlemler
                </button>
                <button
                    className={`btn ${activeTab === 'cards' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('cards')}
                >
                    <CreditCardIcon size={16} /> Kredi Kartları
                    {cardStats.cardCount > 0 && (
                        <span style={{
                            background: 'rgba(255,255,255,0.2)',
                            padding: '2px 8px',
                            borderRadius: 10,
                            fontSize: '0.75rem',
                            marginLeft: 4
                        }}>
                            {cardStats.cardCount}
                        </span>
                    )}
                </button>
            </div>

            {activeTab === 'transactions' && (
                <>
                    {/* Charts */}
                    <div className="grid-2" style={{ marginBottom: 24 }}>
                        <div className="card">
                            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 16 }}>📊 Gelir/Gider Trendi</h3>
                            <ResponsiveContainer width="100%" height={240}>
                                <AreaChart data={monthlyTrend}>
                                    <defs>
                                        <linearGradient id="gradIncome" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="gradExpense" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} />
                                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} />
                                    <Tooltip
                                        formatter={(value: any) => formatCurrency(Number(value))}
                                        contentStyle={{
                                            background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
                                            borderRadius: 10, fontSize: '0.85rem'
                                        }}
                                    />
                                    <Legend />
                                    <Area type="monotone" dataKey="gelir" name="Gelir" stroke="#10b981" fill="url(#gradIncome)" />
                                    <Area type="monotone" dataKey="gider" name="Gider" stroke="#ef4444" fill="url(#gradExpense)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="card">
                            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 16 }}>🍕 Gider Dağılımı</h3>
                            {categoryExpenses.length === 0 ? (
                                <div className="empty-state" style={{ padding: '30px 20px' }}>
                                    <div className="empty-state-icon">📊</div>
                                    <div className="empty-state-text">Bu ay gider kaydı yok</div>
                                </div>
                            ) : (
                                <div>
                                    <ResponsiveContainer width="100%" height={180}>
                                        <PieChart>
                                            <Pie
                                                data={categoryExpenses}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={40}
                                                outerRadius={70}
                                                dataKey="amount"
                                                nameKey="category"
                                            >
                                                {categoryExpenses.map((_, index) => (
                                                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(value: any) => formatCurrency(Number(value))}
                                                contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 10 }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                                        {categoryExpenses.map((item, index) => (
                                            <div key={item.category} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
                                                <span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS[index % COLORS.length] }} />
                                                <span style={{ color: 'var(--text-secondary)' }}>{item.category}</span>
                                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(item.amount)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Transaction List */}
                    <div className="card">
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 16 }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: 700, flex: 1 }}>Son İşlemler</h3>
                            <div className="search-bar" style={{ maxWidth: 240 }}>
                                <Search size={16} />
                                <input
                                    placeholder="İşlem ara..."
                                    value={searchQ}
                                    onChange={e => setSearchQ(e.target.value)}
                                />
                            </div>
                            <select
                                className="form-select"
                                style={{ width: 'auto', minWidth: 100 }}
                                value={filterType}
                                onChange={e => setFilterType(e.target.value as any)}
                            >
                                <option value="all">Tümü</option>
                                <option value="income">Gelir</option>
                                <option value="expense">Gider</option>
                            </select>
                            <button className="btn btn-primary btn-sm" onClick={() => openTxnForm()}>
                                <Plus size={16} /> Ekle
                            </button>
                        </div>

                        {filteredTransactions.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon">💸</div>
                                <div className="empty-state-title">İşlem bulunamadı</div>
                                <div className="empty-state-text">Yeni bir gelir veya gider kaydı ekleyin!</div>
                            </div>
                        ) : (
                            <div>
                                {filteredTransactions.slice(0, 20).map(txn => (
                                    <div key={txn.id} className="transaction-item">
                                        <div className={`transaction-icon ${txn.type}`}>
                                            {txn.type === 'income' ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
                                        </div>
                                        <div className="transaction-info">
                                            <div className="transaction-category">{txn.category}</div>
                                            <div className="transaction-date">
                                                {formatDate(txn.date)} {txn.note && `• ${txn.note}`}
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <span style={{ color: 'var(--text-tertiary)' }}>{paymentIcons[txn.paymentMethod]}</span>
                                        </div>
                                        <div className={`transaction-amount ${txn.type}`}>
                                            {txn.type === 'income' ? '+' : '-'}{formatCurrency(txn.amount)}
                                        </div>
                                        <button
                                            className="btn btn-ghost btn-icon btn-sm"
                                            onClick={() => openTxnForm(txn)}
                                        >
                                            <Edit2 size={14} />
                                        </button>
                                        <button
                                            className="btn btn-ghost btn-icon btn-sm"
                                            onClick={() => dispatch({ type: 'DELETE_TRANSACTION', payload: txn.id })}
                                            style={{ color: '#ef4444' }}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Monthly Breakdown Table */}
                    <div className="card" style={{ marginTop: 24 }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 16 }}>📅 Aylık Döküm</h3>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                                        <th style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>Dönem</th>
                                        <th style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>Gelir</th>
                                        <th style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>Gider</th>
                                        <th style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>Net Durum</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {monthlyTrend.map((month, index) => (
                                        <tr key={index} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                            <td style={{ padding: '12px 8px', fontWeight: 500 }}>{month.month}</td>
                                            <td style={{ padding: '12px 8px', color: '#10b981' }}>
                                                +{formatCurrency(month.gelir)}
                                            </td>
                                            <td style={{ padding: '12px 8px', color: '#ef4444' }}>
                                                -{formatCurrency(month.gider)}
                                            </td>
                                            <td style={{
                                                padding: '12px 8px',
                                                fontWeight: 600,
                                                color: month.net >= 0 ? '#10b981' : '#ef4444'
                                            }}>
                                                {formatCurrency(month.net)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'cards' && (
                <>
                    {/* Credit Card Summary */}
                    <div className="grid-2" style={{ marginBottom: 24 }}>
                        <div className="card" style={{ borderLeft: '4px solid #ef4444' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                                <div style={{
                                    width: 44, height: 44, borderRadius: 12,
                                    background: 'rgba(239, 68, 68, 0.1)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    color: '#ef4444'
                                }}>
                                    <CreditCardIcon size={22} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Toplam Borç</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ef4444' }}>
                                        {formatCurrency(cardStats.totalDebt)}
                                    </div>
                                </div>
                            </div>
                            <div className="progress-bar" style={{ marginBottom: 8 }}>
                                <div
                                    className={`progress-bar-fill ${cardStats.utilizationRate > 70 ? 'red' : cardStats.utilizationRate > 40 ? 'orange' : 'green'}`}
                                    style={{ width: `${Math.min(cardStats.utilizationRate, 100)}%` }}
                                />
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                Limit kullanımı: %{cardStats.utilizationRate.toFixed(1)} ({formatCurrency(cardStats.totalLimit)} limit)
                            </div>
                        </div>

                        <div className="card" style={{ borderLeft: '4px solid #f59e0b' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                                <div style={{
                                    width: 44, height: 44, borderRadius: 12,
                                    background: 'rgba(245, 158, 11, 0.1)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    color: '#f59e0b'
                                }}>
                                    <Calendar size={22} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Bu Ay Ödenecek</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>
                                        {formatCurrency(cardStats.totalMinPayment)}
                                    </div>
                                </div>
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                {cardStats.upcomingDue.length > 0 ? (
                                    <>
                                        En yakın: <strong>{cardStats.upcomingDue[0].card.bankName}</strong> - {cardStats.upcomingDue[0].daysUntilDue} gün
                                    </>
                                ) : (
                                    'Yaklaşan ödeme yok'
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Credit Card List Header */}
                    <div className="card">
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 16 }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: 700, flex: 1 }}>💳 Kredi Kartlarım</h3>
                            <button className="btn btn-primary btn-sm" onClick={() => openCardForm()}>
                                <Plus size={16} /> Kart Ekle
                            </button>
                        </div>

                        {creditCards.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon">💳</div>
                                <div className="empty-state-title">Kredi kartı bulunamadı</div>
                                <div className="empty-state-text">Kredi kartlarınızı ekleyerek borçlarınızı takip edin!</div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                {creditCards.filter(c => c.isActive).map(card => {
                                    const cardInstallments = getCardInstallments(card.id);
                                    const monthlyInstTotal = getMonthlyInstallmentTotal(card.id);
                                    const utilizationPercent = (card.currentDebt / card.cardLimit) * 100;
                                    const dueDay = card.dueDate;
                                    const currentDay = today.getDate();
                                    let daysUntilDue = dueDay - currentDay;
                                    if (daysUntilDue < 0) daysUntilDue += 30;
                                    const isDueSoon = daysUntilDue <= 5 && card.currentDebt > 0;

                                    return (
                                        <div key={card.id} style={{
                                            padding: 0,
                                            borderRadius: 16,
                                            border: `1px solid ${isDueSoon ? 'rgba(239,68,68,0.3)' : 'var(--border-color)'}`,
                                            background: isDueSoon ? 'rgba(239,68,68,0.02)' : 'var(--bg-secondary)',
                                            overflow: 'hidden'
                                        }}>
                                            {/* Card Header with Bank Color */}
                                            <div style={{
                                                padding: '16px 20px',
                                                background: `linear-gradient(135deg, ${card.color}33, ${card.color}11)`,
                                                borderBottom: `1px solid ${card.color}33`
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                                    <div style={{
                                                        width: 50, height: 50, borderRadius: 12,
                                                        background: card.color,
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        color: 'white',
                                                        fontWeight: 700,
                                                        fontSize: '0.9rem',
                                                        boxShadow: `0 4px 12px ${card.color}40`
                                                    }}>
                                                        <Building2 size={24} />
                                                    </div>
                                                    <div style={{ flex: 1 }}>
                                                        <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                                                            {card.bankName}
                                                        </div>
                                                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                                            {card.cardName} •••• {card.cardLastFour}
                                                        </div>
                                                    </div>
                                                    <div style={{ textAlign: 'right' }}>
                                                        <div style={{ fontSize: '1.3rem', fontWeight: 700, color: card.currentDebt > 0 ? '#ef4444' : '#10b981' }}>
                                                            {formatCurrency(card.currentDebt)}
                                                        </div>
                                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                                            / {formatCurrency(card.cardLimit)}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Card Body */}
                                            <div style={{ padding: '16px 20px' }}>
                                                {/* Progress bar */}
                                                <div className="progress-bar" style={{ marginBottom: 12 }}>
                                                    <div
                                                        className={`progress-bar-fill ${utilizationPercent > 70 ? 'red' : utilizationPercent > 40 ? 'orange' : 'green'}`}
                                                        style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
                                                    />
                                                </div>

                                                {/* Stats Row */}
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 12 }}>
                                                    <div style={{ textAlign: 'center', padding: '8px', background: 'var(--bg-tertiary)', borderRadius: 8 }}>
                                                        <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginBottom: 2 }}>Asgari Ödeme</div>
                                                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                                                            {formatCurrency(card.minimumPayment)}
                                                        </div>
                                                    </div>
                                                    <div style={{ textAlign: 'center', padding: '8px', background: 'var(--bg-tertiary)', borderRadius: 8 }}>
                                                        <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginBottom: 2 }}>Son Ödeme</div>
                                                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: isDueSoon ? '#ef4444' : 'var(--text-primary)' }}>
                                                            {card.dueDate}. gün
                                                            {isDueSoon && <AlertTriangle size={12} style={{ marginLeft: 4, display: 'inline' }} />}
                                                        </div>
                                                    </div>
                                                    <div style={{ textAlign: 'center', padding: '8px', background: 'var(--bg-tertiary)', borderRadius: 8 }}>
                                                        <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginBottom: 2 }}>Ekstre Kesim</div>
                                                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                                                            {card.statementDate}. gün
                                                        </div>
                                                    </div>
                                                    <div style={{ textAlign: 'center', padding: '8px', background: 'var(--bg-tertiary)', borderRadius: 8 }}>
                                                        <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginBottom: 2 }}>Faiz Oranı</div>
                                                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                                                            %{card.interestRate}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Installments */}
                                                {cardInstallments.length > 0 && (
                                                    <div style={{ marginBottom: 12 }}>
                                                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                            <ShoppingBag size={14} /> Taksitler ({cardInstallments.length})
                                                        </div>
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                            {cardInstallments.map(inst => (
                                                                <div key={inst.id} style={{
                                                                    display: 'flex', alignItems: 'center', gap: 10,
                                                                    padding: '8px 12px', background: 'var(--bg-tertiary)', borderRadius: 8
                                                                }}>
                                                                    <div style={{ flex: 1, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                                                                        {inst.description}
                                                                    </div>
                                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                                                        {inst.paidInstallments}/{inst.installmentCount} taksit
                                                                    </div>
                                                                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                                                                        {formatCurrency(inst.monthlyAmount)}/ay
                                                                    </div>
                                                                    <button
                                                                        className="btn btn-ghost btn-icon btn-sm"
                                                                        onClick={() => dispatch({ type: 'DELETE_INSTALLMENT', payload: inst.id })}
                                                                        style={{ color: '#ef4444' }}
                                                                    >
                                                                        <Trash2 size={12} />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <div style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'right' }}>
                                                            Aylık taksit toplamı: <strong>{formatCurrency(monthlyInstTotal)}</strong>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Action Buttons */}
                                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                                    {card.currentDebt > 0 && (
                                                        <button className="btn btn-primary btn-sm" onClick={() => openPaymentForm(card)}>
                                                            <DollarSign size={14} /> Ödeme Yap
                                                        </button>
                                                    )}
                                                    <button className="btn btn-secondary btn-sm" onClick={() => openInstallmentForm(card)}>
                                                        <Plus size={14} /> Taksit Ekle
                                                    </button>
                                                    <button className="btn btn-ghost btn-sm" onClick={() => openCardForm(card)}>
                                                        <Edit2 size={14} /> Düzenle
                                                    </button>
                                                    <button
                                                        className="btn btn-ghost btn-sm"
                                                        onClick={() => dispatch({ type: 'DELETE_CREDIT_CARD', payload: card.id })}
                                                        style={{ color: '#ef4444' }}
                                                    >
                                                        <Trash2 size={14} /> Sil
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* Transaction Form Modal */}
            <Modal
                isOpen={openModal === 'transaction'}
                onClose={() => { setOpenModal(null); setEditTxn(null); }}
                title={editTxn ? 'İşlemi Düzenle' : 'Yeni İşlem'}
                footer={
                    <>
                        <button className="btn btn-secondary" onClick={() => setOpenModal(null)}>İptal</button>
                        <button className="btn btn-primary" onClick={handleTxnSubmit}>
                            {editTxn ? 'Güncelle' : 'Kaydet'}
                        </button>
                    </>
                }
            >
                <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                    <button
                        className={`btn btn-sm ${formType === 'income' ? 'btn-success' : 'btn-secondary'}`}
                        onClick={() => { setFormType('income'); setFormCategory(''); }}
                        style={{ flex: 1 }}
                    >
                        <ArrowUpRight size={16} /> Gelir
                    </button>
                    <button
                        className={`btn btn-sm ${formType === 'expense' ? 'btn-danger' : 'btn-secondary'}`}
                        onClick={() => { setFormType('expense'); setFormCategory(''); }}
                        style={{ flex: 1 }}
                    >
                        <ArrowDownRight size={16} /> Gider
                    </button>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Tarih</label>
                        <input className="form-input" type="date" value={formDate} onChange={e => setFormDate(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Tutar *</label>
                        <input className="form-input" type="number" min="0" step="0.01" value={formAmount} onChange={e => setFormAmount(e.target.value)} placeholder="0.00" />
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Kategori *</label>
                    <select className="form-select" value={formCategory} onChange={e => setFormCategory(e.target.value)}>
                        <option value="">Seçin...</option>
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Ödeme Yöntemi</label>
                        <select className="form-select" value={formPayment} onChange={e => setFormPayment(e.target.value as PaymentMethod)}>
                            <option value="cash">Nakit</option>
                            <option value="card">Kart</option>
                            <option value="transfer">Havale</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Tekrar</label>
                        <select className="form-select" value={formRepeat} onChange={e => setFormRepeat(e.target.value as RepeatRule)}>
                            <option value="none">Tekrarsız</option>
                            <option value="daily">Günlük</option>
                            <option value="weekly">Haftalık</option>
                            <option value="monthly">Aylık</option>
                        </select>
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Not</label>
                    <input className="form-input" value={formNote} onChange={e => setFormNote(e.target.value)} placeholder="Açıklama..." />
                </div>
            </Modal>

            {/* Credit Card Form Modal */}
            <Modal
                isOpen={openModal === 'card'}
                onClose={() => { setOpenModal(null); setEditCard(null); }}
                title={editCard ? 'Kartı Düzenle' : 'Yeni Kredi Kartı'}
                footer={
                    <>
                        <button className="btn btn-secondary" onClick={() => setOpenModal(null)}>İptal</button>
                        <button className="btn btn-primary" onClick={handleCardSubmit}>{editCard ? 'Güncelle' : 'Ekle'}</button>
                    </>
                }
            >
                <div className="form-group">
                    <label className="form-label">Banka *</label>
                    <select className="form-select" value={cardBank} onChange={e => setCardBank(e.target.value)}>
                        <option value="">Seçin...</option>
                        {BANKS.map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
                    </select>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Kart Adı *</label>
                        <input className="form-input" value={cardName} onChange={e => setCardName(e.target.value)} placeholder="Bonus, Axess, World..." />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Son 4 Hane</label>
                        <input className="form-input" value={cardLastFour} onChange={e => setCardLastFour(e.target.value)} placeholder="1234" maxLength={4} />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Kart Limiti *</label>
                        <input className="form-input" type="number" min="0" value={cardLimit} onChange={e => setCardLimit(e.target.value)} placeholder="25000" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Mevcut Borç</label>
                        <input className="form-input" type="number" min="0" value={cardDebt} onChange={e => setCardDebt(e.target.value)} placeholder="0" />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Ekstre Kesim Günü</label>
                        <input className="form-input" type="number" min="1" max="31" value={cardStatementDate} onChange={e => setCardStatementDate(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Son Ödeme Günü</label>
                        <input className="form-input" type="number" min="1" max="31" value={cardDueDate} onChange={e => setCardDueDate(e.target.value)} />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Asgari Ödeme</label>
                        <input className="form-input" type="number" min="0" value={cardMinPayment} onChange={e => setCardMinPayment(e.target.value)} placeholder="Otomatik hesaplanır" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Faiz Oranı (%)</label>
                        <input className="form-input" type="number" min="0" step="0.01" value={cardInterestRate} onChange={e => setCardInterestRate(e.target.value)} />
                    </div>
                </div>
            </Modal>

            {/* Card Payment Form Modal */}
            <Modal
                isOpen={openModal === 'cardPayment'}
                onClose={() => { setOpenModal(null); setPaymentCard(null); }}
                title={paymentCard ? `${paymentCard.bankName} - Ödeme` : 'Ödeme Yap'}
                footer={
                    <>
                        <button className="btn btn-secondary" onClick={() => setOpenModal(null)}>İptal</button>
                        <button className="btn btn-primary" onClick={handlePaymentSubmit}>Ödemeyi Kaydet</button>
                    </>
                }
            >
                {paymentCard && (
                    <div style={{ padding: 14, borderRadius: 10, background: 'var(--bg-tertiary)', marginBottom: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Mevcut borç:</span>
                            <span style={{ fontWeight: 700, color: '#ef4444' }}>{formatCurrency(paymentCard.currentDebt)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Asgari ödeme:</span>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(paymentCard.minimumPayment)}</span>
                        </div>
                    </div>
                )}

                <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                    <button
                        className={`btn btn-sm ${paymentType === 'minimum' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => { setPaymentType('minimum'); setPaymentAmount(paymentCard?.minimumPayment.toString() || ''); }}
                        style={{ flex: 1 }}
                    >
                        Asgari
                    </button>
                    <button
                        className={`btn btn-sm ${paymentType === 'partial' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => { setPaymentType('partial'); setPaymentAmount(''); }}
                        style={{ flex: 1 }}
                    >
                        Kısmi
                    </button>
                    <button
                        className={`btn btn-sm ${paymentType === 'full' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => { setPaymentType('full'); setPaymentAmount(paymentCard?.currentDebt.toString() || ''); }}
                        style={{ flex: 1 }}
                    >
                        Tam Ödeme
                    </button>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Ödeme Tutarı *</label>
                        <input className="form-input" type="number" min="0" step="0.01" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} placeholder="0.00" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Tarih</label>
                        <input className="form-input" type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} />
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Not</label>
                    <input className="form-input" value={paymentNote} onChange={e => setPaymentNote(e.target.value)} placeholder="Ödeme notu..." />
                </div>
            </Modal>

            {/* Installment Form Modal */}
            <Modal
                isOpen={openModal === 'installment'}
                onClose={() => { setOpenModal(null); setSelectedCard(null); }}
                title={selectedCard ? `${selectedCard.bankName} - Taksit Ekle` : 'Taksit Ekle'}
                footer={
                    <>
                        <button className="btn btn-secondary" onClick={() => setOpenModal(null)}>İptal</button>
                        <button className="btn btn-primary" onClick={handleInstallmentSubmit}>Ekle</button>
                    </>
                }
            >
                <div className="form-group">
                    <label className="form-label">Açıklama *</label>
                    <input className="form-input" value={instDescription} onChange={e => setInstDescription(e.target.value)} placeholder="Telefon, Beyaz Eşya, vb..." />
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Toplam Tutar *</label>
                        <input className="form-input" type="number" min="0" value={instTotalAmount} onChange={e => setInstTotalAmount(e.target.value)} placeholder="0.00" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Taksit Sayısı *</label>
                        <select className="form-select" value={instCount} onChange={e => setInstCount(e.target.value)}>
                            {[3, 6, 9, 12, 18, 24, 36].map(n => <option key={n} value={n}>{n} Taksit</option>)}
                        </select>
                    </div>
                </div>

                {instTotalAmount && instCount && (
                    <div style={{ padding: 14, borderRadius: 10, background: 'var(--bg-tertiary)', marginBottom: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Aylık taksit:</span>
                            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                {formatCurrency(parseFloat(instTotalAmount) / parseInt(instCount))}
                            </span>
                        </div>
                    </div>
                )}

                <div className="form-group">
                    <label className="form-label">Başlangıç Tarihi</label>
                    <input className="form-input" type="date" value={instStartDate} onChange={e => setInstStartDate(e.target.value)} />
                </div>
            </Modal>
        </div>
    );
}
