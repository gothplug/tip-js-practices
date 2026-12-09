# Технологии индустриального программирования

Учебный репозиторий практических работ по JavaScript (3 семестр).

## Автор

Имя: Попов Илья Сергеевич
Группа: ЭФБО-06-25

## Практические работы

- [Практическая работа № 1](./practice-01/README.md) — основы языка, типы, условия и циклы
- [Практическая работа № 2](./practice-02/README.md) — функции, объекты, массивы и ES-модули
- [Практическая работа № 3](./practice-03/README.md) — DOM, события и отрисовка интерфейса
- [Практическая работа № 4](./practice-04/README.md) — формы, валидация и локальное хранение данных
- [Практическая работа № 5](./practice-05/README.md) — асинхронные операции и получение данных с сервера
- [Практическая работа № 6](./practice-06/README.md) — подключение браузерного приложения к API
- [Практическая работа № 7](./practice-07/README.md) — компонентный интерфейс на React
- [Практическая работа № 8](./practice-08/README.md) — работа React-приложения с API
- [Практическая работа № 9](./practice-09/README.md) — HTTP API на Express
- [Практическая работа № 10](./practice-10/README.md) — операции изменения данных и интеграция с клиентом
- [Практическая работа № 11](./practice-11/README.md) — проектирование и создание базы данных PostgreSQL
- [Практическая работа № 12](./practice-12/README.md) — подключение API к базе данных

## Индивидуальный вариант

Номер в журнале N = 20, вариант считается по формуле `((N - 1) % 8) + 1 = 4`.

| Работа | Что задаёт вариант 4 |
|---|---|
| ПР1 | `totalTasks = 20`, `completedTasks = 11`, `dailyLimit = 6` |
| ПР2, ПР3, ПР4 | набор `variantTasks` из шести задач, тема «Подготовка семинара» |
| ПР5 | фильтр `{ priority: "medium" }`, ожидаемые id `[1, 10, 19, 28]` |
| ПР6 | начальный фильтр `priority=medium`, создание задачи среднего приоритета |
| ПР7, ПР8 | начальный фильтр среднего приоритета, создание задачи среднего приоритета |
| ПР9 | `GET /api/tasks?priority=medium` возвращает id 1, 10, 19 и 28 |
| ПР10 | начальный фильтр `priority=medium`, создание задачи среднего приоритета, удаление и следующий id |
| ПР11 | число задач каждого приоритета: high 5, medium 4, low 3 |
| ПР12 | начальный фильтр `priority=medium`, создание задачи, удаление и следующий id после перезапуска API |

Общие контрольные наборы (`demoTasks`) при этом не заменяются: проверки выполняются
и на них тоже.

## Запуск

```bash
# ПР1 (Node.js)
node practice-01/js/progress.js

# ПР2: демонстрационный сценарий и проверки
node practice-02/src/main.js
node practice-02/checks.js

# ПР3: локальный сервер (http://127.0.0.1:5503/)
cd practice-03 && npm start

# ПР4: проверки и локальный сервер (http://127.0.0.1:5504/)
cd practice-04 && npm test && npm start

# ПР5: проверки, затем API (http://127.0.0.1:5505/api) и клиент во втором терминале
cd practice-05 && npm test
cd practice-05 && npm start
cd practice-05 && npm run client

# ПР6: проверки, затем API и приложение (http://127.0.0.1:5506/)
cd practice-06 && npm test && npm start

# ПР7: React-приложение (http://127.0.0.1:5173/)
cd practice-07 && npm ci && npm run dev

# ПР8: API и клиент в отдельных терминалах
cd practice-08 && npm ci && npm run api
cd practice-08 && npm run dev

# ПР9: API на Express (http://127.0.0.1:5505/api)
cd practice-09 && npm ci && npm start

# ПР10: проверки, затем API (http://127.0.0.1:5505/api) и клиент ПР8 во втором терминале
cd practice-10 && npm ci && npm test
cd practice-10 && npm start
cd practice-08 && npm run dev

# ПР11: схема, начальные данные и запросы в локальной базе tip_tasks
cd practice-11 && psql -X -h 127.0.0.1 -p 5432 -U tip_app -d tip_tasks -v ON_ERROR_STOP=1 -1 -f sql/01_schema.sql
cd practice-11 && psql -X -h 127.0.0.1 -p 5432 -U tip_app -d tip_tasks -v ON_ERROR_STOP=1 -1 -f sql/02_seed.sql

# ПР12: проверки, затем API на PostgreSQL (http://127.0.0.1:5505/api) и клиент ПР8
cd practice-12 && npm ci && npm test
cd practice-12 && npm start
cd practice-08 && npm run dev
```

Перед запуском ПР10 и ПР12 нужен `.env`: в `practice-12` по образцу `.env.example`
указывается `DATABASE_URL`, в `practice-08` — `VITE_API_URL=http://127.0.0.1:5505/api`.
Порт 5505 одновременно занимает только один сервер: ПР9, ПР10 или ПР12.

Для ПР3, ПР4 и ПР6 модули подключаются через `type="module"`, поэтому страница
открывается через локальный сервер, а не двойным щелчком по `index.html`.
