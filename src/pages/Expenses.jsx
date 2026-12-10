import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Plus, Search } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Segmented from '../components/Segmented.jsx';
import RowActions from '../components/RowActions.jsx';
import ChartCard from '../components/dashboard/ChartCard.jsx';
import IncomeExpenseChart from '../components/charts/IncomeExpenseChart.jsx';
import BudgetCard from '../components/expenses/BudgetCard.jsx';
import TransactionForm from '../components/forms/TransactionForm.jsx';
import useUserData from '../hooks/useUserData.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getSettings } from '../services/settingsService.js';
import { listTransactions, createTransaction, updateTransaction, deleteTransaction } from '../services/expenseService.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/constants.js';
import { formatCurrency, formatDate } from '../utils/format.js';
import { parseDateKey } from '../utils/date.js';
import { filterTransactions, groupByDate, monthlyIncomeExpense, periodBounds, sumBy } from '../utils/stats.js';

const loadExpenseData = async (uid) => {
  const [transactions, settings] = await Promise.all([listTransactions(uid), getSettings(uid)]);
  return { transactions, settings };
};

const DEFAULT_FILTERS = { query: '', type: 'all', category: 'all', from: '', to: '' };
const ALL_CATEGORIES = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])];
const TYPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'expense', label: 'Expenses' },
  { value: 'income', label: 'Income' },
];

export default function Expenses() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useUserData(loadExpenseData);
  const [searchParams, setSearchParams] = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  // Quick action links from the dashboard open the form directly.
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const currency = data?.settings.currency ?? 'INR';
  const fmt = (value) => formatCurrency(value, currency);

  const stats = useMemo(() => {
    if (!data) return null;
    const { today, monthStart, monthEnd } = periodBounds();
    const monthItems = data.transactions.filter((t) => t.date >= monthStart && t.date <= monthEnd);
    const income = sumBy(monthItems.filter((t) => t.type === 'income'), (t) => t.amount);
    const expense = sumBy(monthItems.filter((t) => t.type === 'expense'), (t) => t.amount);
    const todayExpense = sumBy(
      data.transactions.filter((t) => t.date === today && t.type === 'expense'),
      (t) => t.amount
    );
    return {
      income,
      expense,
      net: income - expense,
      todayExpense,
      series: monthlyIncomeExpense(data.transactions),
    };
  }, [data]);

  const filtered = useMemo(() => filterTransactions(data?.transactions ?? [], filters), [data, filters]);
  const groups = useMemo(() => groupByDate(filtered), [filtered]);
  const filtersActive = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);
  const setFilter = (name) => (e) => setFilters((f) => ({ ...f, [name]: e.target.value }));

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (t) => {
    setEditing(t);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const handleSave = async (payload) => {
    if (editing) {
      await updateTransaction(user.uid, editing.id, payload);
      toast.success('Transaction updated');
    } else {
      await createTransaction(user.uid, payload);
      toast.success('Transaction added');
    }
    closeForm();
    reload();
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteTransaction(user.uid, pendingDelete.id);
      toast.success('Transaction deleted');
      setPendingDelete(null);
      reload();
    } catch (err) {
      console.error(err);
      toast.error('Could not delete the transaction. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const header = (
    <PageHeader
      title="Expenses"
      subtitle="Track income, spending and your monthly budget"
      actions={
        <button type="button" className="btn-primary" onClick={openNew}>
          <Plus className="h-4 w-4" />
          Add transaction
        </button>
      }
    />
  );

  if (loading && !data) {
    return (
      <>
        {header}
        <Spinner label="Loading transactions…" />
      </>
    );
  }

  if (error && !data) {
    return (
      <>
        {header}
        <div className="space-y-4">
          <Alert>{error}</Alert>
          <button type="button" onClick={reload} className="btn-primary">Try again</button>
        </div>
      </>
    );
  }

  return (
    <>
      {header}
      {error && <div className="mb-4"><Alert>{error}</Alert></div>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Today's expenses" value={fmt(stats.todayExpense)} accent="rose" hint="Spent today" />
        <StatCard label="Income this month" value={fmt(stats.income)} accent="emerald" hint="Received this month" />
        <StatCard label="Expenses this month" value={fmt(stats.expense)} accent="amber" hint="Spent this month" />
        <StatCard
          label="Net this month"
          value={fmt(stats.net)}
          accent={stats.net >= 0 ? 'indigo' : 'rose'}
          hint={stats.net >= 0 ? 'You saved more than you spent' : 'You spent more than you earned'}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <ChartCard title="Income vs expenses" subtitle="Last 6 months" className="lg:col-span-2">
          <IncomeExpenseChart data={stats.series} currency={currency} />
        </ChartCard>
        <BudgetCard
          uid={user.uid}
          budget={data.settings.monthlyBudget}
          spent={stats.expense}
          currency={currency}
          onSaved={reload}
        />
      </div>

      <section className="card mt-6">
        <div className="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search transactions"
              placeholder="Search title, category, description…"
              className="input pl-9"
              value={filters.query}
              onChange={setFilter('query')}
            />
          </div>
          <Segmented
            ariaLabel="Filter by type"
            options={TYPE_OPTIONS}
            value={filters.type}
            onChange={(type) => setFilters((f) => ({ ...f, type }))}
          />
          <select aria-label="Filter by category" className="input" value={filters.category} onChange={setFilter('category')}>
            <option value="all">All categories</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <input type="date" aria-label="From date" className="input" value={filters.from} onChange={setFilter('from')} />
            <input type="date" aria-label="To date" className="input" value={filters.to} onChange={setFilter('to')} />
          </div>
        </div>
        {filtersActive && (
          <button type="button" className="btn-ghost mb-2 !px-2" onClick={() => setFilters(DEFAULT_FILTERS)}>
            Clear filters
          </button>
        )}

        {data.transactions.length === 0 ? (
          <EmptyState
            icon={Plus}
            title="No transactions yet"
            description="Add your first income or expense to start tracking."
            action={<button type="button" className="btn-primary" onClick={openNew}>Add transaction</button>}
          />
        ) : groups.length === 0 ? (
          <EmptyState title="No transactions match your filters" description="Try a different search or clear the filters." />
        ) : (
          groups.map((group) => {
            const dayExpense = sumBy(group.items.filter((t) => t.type === 'expense'), (t) => t.amount);
            return (
              <div key={group.date}>
                <div className="flex items-center justify-between px-1 pb-1 pt-4 text-xs font-medium uppercase tracking-wide text-slate-400">
                  <span>{formatDate(parseDateKey(group.date))}</span>
                  <span>Spent {fmt(dayExpense)}</span>
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {group.items.map((t) => {
                    const isIncome = t.type === 'income';
                    return (
                      <li key={t.id} className="flex items-center gap-3 py-3">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isIncome
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
                        }`}>
                          {isIncome ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{t.title}</p>
                          <p className="truncate text-xs text-slate-500">
                            {[t.category, t.paymentMethod].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <span className={`shrink-0 text-sm font-semibold ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                          {isIncome ? '+' : '−'}{fmt(t.amount)}
                        </span>
                        <RowActions label={t.title} onEdit={() => openEdit(t)} onDelete={() => setPendingDelete(t)} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}
      </section>

      <Modal open={formOpen} onClose={closeForm} title={editing ? 'Edit transaction' : 'New transaction'}>
        <TransactionForm record={editing} currency={currency} onSubmit={handleSave} onCancel={closeForm} />
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete transaction?"
        message={pendingDelete ? `"${pendingDelete.title}" will be removed permanently.` : ''}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
