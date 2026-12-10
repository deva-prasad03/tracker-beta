import { createCrudService, fetchByDateRange, fetchRecent } from './firestoreUtils.js';

const NAME = 'transactions';
const crud = createCrudService(NAME);

export const getTransactionsInRange = (uid, start, end) => fetchByDateRange(uid, NAME, start, end);
export const getRecentTransactions = (uid, count) => fetchRecent(uid, NAME, count);

export const listTransactions = crud.list;
export const createTransaction = crud.create;
export const updateTransaction = crud.update;
export const deleteTransaction = crud.remove;
