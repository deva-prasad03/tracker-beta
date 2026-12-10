import { CURRENCIES } from './constants.js';
import { isValidDateKey } from './date.js';

export const isValidEmail = (value = '') => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const isBlank = (v) => v === '' || v === null || v === undefined;
const inRange = (v, min, max) => !isBlank(v) && !Number.isNaN(Number(v)) && Number(v) >= min && Number(v) <= max;
const isWhole = (v) => Number.isInteger(Number(v));
const withinLength = (text, max) => (text ?? '').trim().length <= max;
const MAX_AMOUNT = 100000000;

export function validateLogin({ email, password }) {
  const errors = {};
  if (!isValidEmail(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';
  return errors;
}

export function validateRegister({ name, email, password, confirm }) {
  const errors = { ...validateDisplayName(name) };
  if (!isValidEmail(email)) errors.email = 'Enter a valid email address.';
  if (password.length < 6) errors.password = 'Password must be at least 6 characters.';
  if (confirm !== password) errors.confirm = 'Passwords do not match.';
  return errors;
}

export function validateEmailOnly(email) {
  return isValidEmail(email) ? {} : { email: 'Enter a valid email address.' };
}

export function validateDisplayName(name = '') {
  const trimmed = name.trim();
  if (!trimmed) return { name: 'Name is required.' };
  if (trimmed.length > 60) return { name: 'Name must be 60 characters or fewer.' };
  return {};
}

export function validateTransaction(v) {
  const e = {};
  if (!inRange(v.amount, 0.01, MAX_AMOUNT)) e.amount = 'Enter an amount between 0.01 and 100,000,000.';
  if (!v.title?.trim()) e.title = 'Title is required.';
  else if (!withinLength(v.title, 100)) e.title = 'Title must be 100 characters or fewer.';
  if (!v.category) e.category = 'Choose a category.';
  if (!isValidDateKey(v.date)) e.date = 'Choose a valid date.';
  if (!withinLength(v.description, 500)) e.description = 'Description must be 500 characters or fewer.';
  return e;
}

export function validateExercise(v) {
  const e = {};
  if (!v.name?.trim()) e.name = 'Exercise name is required.';
  else if (!withinLength(v.name, 80)) e.name = 'Name must be 80 characters or fewer.';
  if (!v.type) e.type = 'Choose an exercise type.';
  if (!inRange(v.durationMinutes, 1, 1440) || !isWhole(v.durationMinutes)) {
    e.durationMinutes = 'Enter whole minutes between 1 and 1440.';
  }
  if (!isValidDateKey(v.date)) e.date = 'Choose a valid date.';
  if (!withinLength(v.notes, 500)) e.notes = 'Notes must be 500 characters or fewer.';
  return e;
}

export function validateSession(v) {
  const e = {};
  if (!v.subjectId) e.subjectId = 'Choose a subject.';
  if (!v.topic?.trim()) e.topic = 'Topic is required.';
  else if (!withinLength(v.topic, 120)) e.topic = 'Topic must be 120 characters or fewer.';
  if (!inRange(v.durationMinutes, 1, 1440) || !isWhole(v.durationMinutes)) {
    e.durationMinutes = 'Enter whole minutes between 1 and 1440.';
  }
  if (!isValidDateKey(v.date)) e.date = 'Choose a valid date.';
  if (!withinLength(v.notes, 500)) e.notes = 'Notes must be 500 characters or fewer.';
  return e;
}

export function validateSubject(v) {
  const e = {};
  if (!v.name?.trim()) e.name = 'Subject name is required.';
  else if (!withinLength(v.name, 60)) e.name = 'Name must be 60 characters or fewer.';
  if (!v.color) e.color = 'Choose a colour.';
  return e;
}

export function validateBudget(value) {
  return inRange(value, 0, MAX_AMOUNT) ? {} : { monthlyBudget: 'Enter an amount from 0 to 100,000,000 (0 means no budget).' };
}

export function validatePreferences(v) {
  const e = {};
  if (!CURRENCIES.some((c) => c.code === v.currency)) e.currency = 'Choose a supported currency.';
  if (!inRange(v.dailyStudyTarget, 0, 1440) || !isWhole(v.dailyStudyTarget)) e.dailyStudyTarget = 'Enter whole minutes from 0 to 1440.';
  if (!inRange(v.dailyExerciseTarget, 0, 1440) || !isWhole(v.dailyExerciseTarget)) e.dailyExerciseTarget = 'Enter whole minutes from 0 to 1440.';
  if (!inRange(v.monthlyBudget, 0, MAX_AMOUNT)) e.monthlyBudget = 'Enter an amount from 0 to 100,000,000 (0 means no budget).';
  return e;
}
