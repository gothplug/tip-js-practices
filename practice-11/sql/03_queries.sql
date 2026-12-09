-- Q1. Все задачи с названием категории.
SELECT
  t.id,
  t.title,
  t.completed,
  t.priority,
  t.category_id AS "categoryId",
  c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON c.id = t.category_id
ORDER BY t.id;

-- Q2. Незавершённые задачи высокого приоритета в категории 2.
SELECT
  t.id,
  t.title,
  t.priority,
  t.category_id AS "categoryId"
FROM public.tasks t
WHERE NOT t.completed
  AND t.priority = 'high'
  AND t.category_id = 2
ORDER BY t.id;

-- Q3. Поиск ПРОВЕР в названии без учёта регистра.
SELECT
  t.id,
  t.title
FROM public.tasks t
WHERE t.title ILIKE '%ПРОВЕР%'
ORDER BY t.id;

-- Q4. Число задач в каждой категории; пустые категории сохраняются LEFT JOIN.
SELECT
  c.id AS category_id,
  c.name AS category_name,
  count(t.id) AS tasks_total
FROM public.categories c
LEFT JOIN public.tasks t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5. Выполненные и невыполненные задачи по категориям.
SELECT
  c.id AS category_id,
  c.name AS category_name,
  count(t.id) FILTER (WHERE t.completed) AS completed_total,
  count(t.id) FILTER (WHERE NOT t.completed) AS active_total
FROM public.categories c
LEFT JOIN public.tasks t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6. Категории, у которых не менее четырёх задач.
SELECT
  c.id AS category_id,
  c.name AS category_name,
  count(t.id) AS tasks_total
FROM public.categories c
JOIN public.tasks t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7. Одна задача с именами полей API.
SELECT
  t.id,
  t.title,
  t.completed,
  t.priority,
  t.category_id AS "categoryId"
FROM public.tasks t
WHERE t.id = 4
ORDER BY t.id;
