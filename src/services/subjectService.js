import { createCrudService } from './firestoreUtils.js';

const crud = createCrudService('subjects', { field: 'name', direction: 'asc', max: 200 });

export const listSubjects = crud.list;
export const createSubject = crud.create;
export const updateSubject = crud.update;
export const deleteSubject = crud.remove;
