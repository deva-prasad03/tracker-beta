import { createCrudService, fetchByDateRange, fetchRecent } from './firestoreUtils.js';

const NAME = 'exercises';
const crud = createCrudService(NAME);

export const getExercisesInRange = (uid, start, end) => fetchByDateRange(uid, NAME, start, end);
export const getRecentExercises = (uid, count) => fetchRecent(uid, NAME, count);

export const listExercises = crud.list;
export const createExercise = crud.create;
export const updateExercise = crud.update;
export const deleteExercise = crud.remove;
