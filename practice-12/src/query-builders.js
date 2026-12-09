export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters) {
  const values = [];
  const conditions = [];

  if (filters.completed !== null && filters.completed !== undefined) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }
  if (filters.priority !== null && filters.priority !== undefined) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }
  if (filters.categoryId !== null && filters.categoryId !== undefined) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }
  if (filters.q) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const where = conditions.length > 0 ? `\nWHERE ${conditions.join(' AND ')}` : '';
  return {
    text: `SELECT${taskColumns}\nFROM public.tasks${where}\nORDER BY id`,
    values,
  };
}

const UPDATE_COLUMNS = [
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
];

export function buildUpdateTaskQuery(id, changes) {
  for (const name of Object.keys(changes)) {
    if (!UPDATE_COLUMNS.some(([field]) => field === name)) {
      throw new TypeError(`Неизвестное поле изменения: ${name}.`);
    }
  }

  const values = [];
  const assignments = [];
  for (const [field, column] of UPDATE_COLUMNS) {
    if (!Object.hasOwn(changes, field)) continue;
    values.push(changes[field]);
    assignments.push(`${column} = $${values.length}`);
  }
  if (assignments.length === 0) throw new TypeError('Нет полей для изменения.');

  values.push(id);
  return {
    text: `UPDATE public.tasks SET ${assignments.join(', ')} WHERE id = $${values.length} RETURNING${taskColumns}`,
    values,
  };
}
