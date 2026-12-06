# backend

FastAPI + SQLite，为前端提供 `/api/visits` 的增删改查。

## 启动

```powershell
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

- 数据库：`backend/data/visits.db`，启动时自动建表
- 交互文档：http://127.0.0.1:8000/docs

## 说明

- 不需要额外的数据库服务，使用 Python 标准库 `sqlite3`
- 记录字段：`province`、`city`、`place`、`visitedMonth`（`YYYY-MM`）、`category`、`rating`（1–5，可空）、`note`
- 旧版本数据没有城市时 `city` 为空字符串，可在前端编辑补录
