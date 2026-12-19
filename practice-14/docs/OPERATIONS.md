# Эксплуатационная памятка

Команды выполняются из `practice-14`. Настройка переменных описана в [README](../README.md).

## Запуск и проверка состояния

```bash
docker compose config --quiet
docker compose up --build -d --wait
docker compose ps
curl -fsS http://127.0.0.1:5505/health/live
curl -fsS http://127.0.0.1:5505/health/ready
npm run smoke
docker compose logs --tail=50 api
```

Успешный liveness отвечает 200 и подтверждает доступность HTTP. Успешный readiness отвечает 200 с `status: ready` и версией. При смене хостового порта скорректировать адрес команд и `SMOKE_BASE_URL`.

## Остановка

```bash
docker compose stop api
docker compose down
```

API получает SIGTERM, прекращает приём соединений и завершает активные запросы. Обычный `down` сохраняет named volume PostgreSQL.

## Резервирование и восстановление

Перед восстановлением проверяются Compose-проект и выбранная учебная база. Остановить API, сделать резервную копию, затем восстановить её в отдельную пустую базу. Пример ниже рассчитан на новый экземпляр базы `tip_tasks_restore`; имя должно быть свободно.

```bash
umask 077
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > tip-pr14.dump
docker compose exec -T db sh -c 'createdb -U "$POSTGRES_USER" tip_tasks_restore'
docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" --exit-on-error -d tip_tasks_restore' < tip-pr14.dump
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d tip_tasks_restore -c "SELECT count(*) FROM tasks"'
```

Для использования восстановленной базы изменить `POSTGRES_DB` локально и пересоздать сервисы без удаления тома. Дамп хранится вне репозитория. Команда `docker compose down -v` удаляет учебные данные и для обычной остановки не применяется.

## Диагностика

| Симптом                     | Проверка                                                   | Действие                                                                 |
| --------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| API не запускается          | `docker compose ps`, `docker compose logs --tail=50 api`   | Проверить переменные и свободный хостовый порт.                          |
| Liveness 200, readiness 503 | `docker compose logs --tail=50 db`, `docker compose ps`    | Проверить состояние PostgreSQL и подключение. Затем повторить readiness. |
| Smoke не соединяется с API  | Проверить опубликованный порт и `SMOKE_BASE_URL`           | Установить адрес по фактическому порту из `compose ps`.                  |
| Ответ API 4xx               | Сверить метод, JSON и заголовок `X-Request-Id` с логом API | Исправить запрос и повторить его.                                        |
| Нет информационных событий  | Проверить заданный `LOG_LEVEL`                             | Для диагностики применить `info` и пересоздать API.                      |
| Ошибка восстановления       | Проверить код возврата `pg_restore` и выбранную базу       | Повторить в новой пустой учебной базе с корректным дампом.               |

## Ограничения

API учебный, авторизация и автоматическое резервирование отсутствуют. Один Compose-проект хранит данные в одном томе. Готовность проверяет доступность базы; целостность схемы дополнительно проверяет DB-тест.
