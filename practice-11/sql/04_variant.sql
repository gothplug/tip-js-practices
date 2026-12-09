-- Индивидуальный вариант 4 (номер в журнале 20, ((20 - 1) % 8) + 1 = 4).
-- Число задач каждого приоритета; порядок high, medium, low задаётся CASE.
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
  END;
