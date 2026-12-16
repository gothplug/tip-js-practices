// ПР11: выполнение SQL-запросов из Node.js через драйвер pg.
// Запуск: node queries.js        — все запросы Q1–Q7 и вариант 4
//         node queries.js 4 5    — только выбранные запросы
// Строка подключения берётся из DATABASE_URL (переменная окружения или .env).

import pg from 'pg';

const { Pool } = pg;

const QUERIES = {
  1: {
    title: 'Q1. Все задачи с названием категории',
    sql: `
      SELECT
        t.id,
        t.title,
        t.completed,
        t.priority,
        t.category_id AS "categoryId",
        c.name AS category_name
      FROM public.tasks t
      JOIN public.categories c ON c.id = t.category_id
      ORDER BY t.id`,
  },
  2: {
    title: 'Q2. Незавершённые задачи высокого приоритета в категории 2',
    sql: `
      SELECT
        t.id,
        t.title,
        t.priority,
        t.category_id AS "categoryId"
      FROM public.tasks t
      WHERE NOT t.completed
        AND t.priority = 'high'
        AND t.category_id = 2
      ORDER BY t.id`,
  },
  3: {
    title: 'Q3. Поиск ПРОВЕР в названии без учёта регистра',
    sql: `
      SELECT
        t.id,
        t.title
      FROM public.tasks t
      WHERE t.title ILIKE '%ПРОВЕР%'
      ORDER BY t.id`,
  },
  4: {
    title: 'Q4. Число задач в каждой категории',
    sql: `
      SELECT
        c.id AS category_id,
        c.name AS category_name,
        count(t.id) AS tasks_total
      FROM public.categories c
      LEFT JOIN public.tasks t ON t.category_id = c.id
      GROUP BY c.id, c.name
      ORDER BY c.id`,
  },
  5: {
    title: 'Q5. Выполненные и невыполненные задачи по категориям',
    sql: `
      SELECT
        c.id AS category_id,
        c.name AS category_name,
        count(t.id) FILTER (WHERE t.completed) AS completed_total,
        count(t.id) FILTER (WHERE NOT t.completed) AS active_total
      FROM public.categories c
      LEFT JOIN public.tasks t ON t.category_id = c.id
      GROUP BY c.id, c.name
      ORDER BY c.id`,
  },
  6: {
    title: 'Q6. Категории, у которых не менее четырёх задач',
    sql: `
      SELECT
        c.id AS category_id,
        c.name AS category_name,
        count(t.id) AS tasks_total
      FROM public.categories c
      JOIN public.tasks t ON t.category_id = c.id
      GROUP BY c.id, c.name
      HAVING count(t.id) >= 4
      ORDER BY c.id`,
  },
  7: {
    title: 'Q7. Задача id 4 с именами полей API',
    sql: `
      SELECT
        t.id,
        t.title,
        t.completed,
        t.priority,
        t.category_id AS "categoryId"
      FROM public.tasks t
      WHERE t.id = 4
      ORDER BY t.id`,
  },
  v: {
    title: 'Вариант 4. Число задач каждого приоритета',
    sql: `
      SELECT
        t.priority,
        count(*) AS tasks_total
      FROM public.tasks t
      GROUP BY t.priority
      ORDER BY
        CASE t.priority
          WHEN 'high' THEN 1
          WHEN 'medium' THEN 2
          ELSE 3
        END`,
  },
};

function rowsLabel(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} строка`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} строки`;
  return `${count} строк`;
}

// Простое табличное представление результата, как в psql:
// числа выравниваются по правому краю, текст — по левому.
function printTable(rows, fields) {
  if (rows.length === 0) return '(0 строк)';
  const isNumber = (value) => (
    typeof value === 'number' || (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value))
  );
  const numeric = fields.map((field) => (
    rows.every(row => isNumber(row[field.name]))
  ));
  const widths = fields.map((field) => {
    const values = rows.map(row => String(row[field.name] ?? 'NULL'));
    return Math.max(field.name.length, ...values.map(value => value.length));
  });
  const format = (cells, alignByType) => cells
    .map((cell, index) => {
      const text = String(cell);
      return alignByType && numeric[index] ? text.padStart(widths[index]) : text.padEnd(widths[index]);
    })
    .join(' | ')
    .trimEnd();
  const lines = [
    format(fields.map(field => field.name), false),
    widths.map(width => '-'.repeat(width)).join('-+-'),
    ...rows.map((row) => format(fields.map(field => row[field.name] ?? 'NULL'), true)),
  ];
  lines.push(`(${rowsLabel(rows.length)})`);
  return lines.join('\n');
}

// Убирает общий отступ у многострочного SQL, чтобы запрос печатался ровно.
function dedent(text) {
  const lines = text.replace(/^\n+|\s+$/g, '').split('\n');
  const indents = lines
    .filter(line => line.trim().length > 0)
    .map(line => line.match(/^\s*/)[0].length);
  const shift = Math.min(...indents);
  return lines.map(line => line.slice(shift)).join('\n');
}

function loadEnv() {
  if (process.env.DATABASE_URL) return;
  try {
    process.loadEnvFile('.env');
  } catch {
    // файла .env нет — строка подключения должна быть в окружении
  }
}

loadEnv();
const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error('Не задан DATABASE_URL. Укажите его в .env по образцу .env.example.');
  process.exit(1);
}

const args = process.argv.slice(2);
const keys = args.length > 0 ? args : Object.keys(QUERIES);
for (const key of keys) {
  if (!Object.hasOwn(QUERIES, key)) {
    console.error(`Неизвестный запрос: ${key}. Доступны: 1–7 и v.`);
    process.exit(1);
  }
}

const pool = new Pool({ connectionString });
try {
  for (const key of keys) {
    const { title, sql } = QUERIES[key];
    const result = await pool.query(sql);
    console.log(`\n${title}`);
    console.log(dedent(sql));
    console.log('');
    console.log(printTable(result.rows, result.fields));
  }
} finally {
  await pool.end();
}
