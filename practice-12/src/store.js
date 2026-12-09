import { buildListTasksQuery, buildUpdateTaskQuery, taskColumns } from './query-builders.js';
import { seedCategories, seedTasks } from './seed.js';

const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

const SETVAL_CATEGORIES = `SELECT setval(pg_get_serial_sequence('public.categories', 'id'),
  (SELECT max(id) FROM public.categories), true)`;
const SETVAL_TASKS = `SELECT setval(pg_get_serial_sequence('public.tasks', 'id'),
  (SELECT max(id) FROM public.tasks), true)`;

// Один INSERT на таблицу: параметры строятся из фиксированного seed, данные
// запроса пользователя в reset не попадают.
function insertQuery(table, columns, rows) {
  const placeholders = rows.map((row, index) => (
    `(${row.map((value, position) => `$${index * row.length + position + 1}`).join(', ')})`
  ));
  return {
    text: `INSERT INTO public.${table} (${columns.join(', ')}) VALUES ${placeholders.join(', ')}`,
    values: rows.flat(),
  };
}

function taskRow(task) {
  return [task.id, task.title, task.completed, task.priority, task.categoryId];
}

export function createPostgresStore(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('Требуется пул PostgreSQL.');

  return {
    async ping() {
      const result = await pool.query('SELECT 1 AS ok');
      return result.rows[0]?.ok === 1;
    },

    async listCategories() {
      const result = await pool.query('SELECT id, name FROM public.categories ORDER BY id');
      return result.rows;
    },

    async listTasks(filters = noFilters) {
      const query = buildListTasksQuery(filters);
      const result = await pool.query(query);
      return result.rows;
    },

    async getTask(id) {
      const result = await pool.query(
        `SELECT${taskColumns}\nFROM public.tasks\nWHERE id = $1`,
        [id],
      );
      return result.rows[0] ?? null;
    },

    async createTask(value) {
      const result = await pool.query(
        `INSERT INTO public.tasks (title, priority, category_id)\nVALUES ($1, $2, $3)\nRETURNING${taskColumns}`,
        [value.title, value.priority, value.categoryId],
      );
      return result.rows[0];
    },

    async updateTask(id, changes) {
      const query = buildUpdateTaskQuery(id, changes);
      const result = await pool.query(query);
      return result.rows[0] ?? null;
    },

    async deleteTask(id) {
      const result = await pool.query('DELETE FROM public.tasks WHERE id = $1', [id]);
      return result.rowCount === 1;
    },

    async reset() {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM public.tasks');
        await client.query('DELETE FROM public.categories');
        const categoriesInsert = insertQuery(
          'categories',
          ['id', 'name'],
          seedCategories.map(category => [category.id, category.name]),
        );
        await client.query(categoriesInsert.text, categoriesInsert.values);
        const tasksInsert = insertQuery(
          'tasks',
          ['id', 'title', 'completed', 'priority', 'category_id'],
          seedTasks.map(taskRow),
        );
        await client.query(tasksInsert.text, tasksInsert.values);
        await client.query(SETVAL_CATEGORIES);
        await client.query(SETVAL_TASKS);
        await client.query('COMMIT');
        return { reset: true, total: seedTasks.length };
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
