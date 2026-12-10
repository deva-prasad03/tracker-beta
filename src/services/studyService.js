import { createCrudService, fetchByDateRange, fetchRecent } from './firestoreUtils.js';

const NAME = 'studySessions';
const crud = createCrudService(NAME);

export const getStudySessionsInRange = (uid, start, end) => fetchByDateRange(uid, NAME, start, end);
export const getRecentStudySessions = (uid, count) => fetchRecent(uid, NAME, count);

export const listStudySessions = crud.list;
export const createStudySession = crud.create;
export const updateStudySession = crud.update;
export const deleteStudySession = crud.remove;
