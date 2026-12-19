# Сценарий итоговой демонстрации

Версия `1.0.0`, [релизный коммит](https://github.com/gothplug/tip-js-practices/commit/v1.0.0) и [тег v1.0.0](https://github.com/gothplug/tip-js-practices/tree/v1.0.0). План показа — 9 минут. Перед началом собрать образы и подготовить учебный `.env`.

| Время     | Действие                                                                                                                  | Ожидаемое доказательство                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 0:00–1:00 | Показать `git log -1 --oneline v1.0.0`, тег и связь API с PostgreSQL                                                      | Версия согласована с релизом.                                  |
| 1:00–2:00 | `docker compose up -d --wait`, `docker compose ps` и `npm run smoke`                                                      | Оба сервиса готовы, smoke проходит.                            |
| 2:00–4:00 | Создать задачу POST, прочитать по id, изменить PATCH и найти фильтром                                                     | POST 201, GET и PATCH 200, нужная задача есть в выборке.       |
| 4:00–5:00 | Отправить PATCH с неизвестной категорией                                                                                  | 400, корректное тело ошибки.                                   |
| 5:00–6:00 | `docker compose restart api`, дождаться readiness и прочитать задачу                                                      | У задачи сохранены id и обновлённые поля.                      |
| 6:00–7:00 | Запросить ответ с заголовками и найти id через `docker compose logs --tail=50 api`                                        | Один и тот же идентификатор в HTTP и JSON-логе.                |
| 7:00–8:00 | Показать `npm run quality` и [запуск Quality](https://github.com/gothplug/tip-js-practices/actions/workflows/quality.yml) | 57 локальных тестов и результаты CI.                           |
| 8:00–9:00 | Запустить `node --test --test-name-pattern='вариант 6' tests/unit/lifecycle.test.js` и объяснить ограничение времени      | Два активных запроса учитываются, pool закрывается после нуля. |

В отдельном терминале можно показать деградацию: `docker compose stop db`, запросы к `/health/live` и `/health/ready`, затем `docker compose start db` и повтор readiness. Ожидаемые статусы при остановке — 200 и 503 соответственно.

## Запасной сценарий

Использовать [Quality на GitHub](https://github.com/gothplug/tip-js-practices/actions/workflows/quality.yml) и краткий локальный результат: 57 pass, 0 fail, 0 todo, 0 skip; покрытие строк 95,58%, функций 93,33%, ветвей 91,04%. Проверенные ответы health, smoke и перезапуска собраны в отчёте КР5. Для повтора на уже собранных образах — `docker compose up -d --wait`, `npm run smoke`; для прогона без Docker — `npm ci` и `npm run quality`.
