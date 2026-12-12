# backend

FastAPI + PostgreSQL（psycopg 3 连接池），为前端提供 `/api/visits` 的增删改查。

## 启动

1. 确认目标库。本机 5432 已映射到服务器 PG，同一实例里有两套库：

   | 库 | 用途 | 谁连 |
   | --- | --- | --- |
   | `full_coding_dev` | 测试库 | 本地开发 |
   | `full_coding` | 正式库 | 服务器上部署的后端 |

   本地调试**只连 `full_coding_dev`**，别把 `.env` 指向 `full_coding`，否则一条调试用的 DELETE 就打到线上数据上了。库不存在时先建：

```sql
CREATE DATABASE full_coding_dev;
```

2. 配置连接串：

```powershell
Copy-Item .env.example .env
# 编辑 .env，填入真实密码（默认连 full_coding_dev）
```

3. 建表。结构由 `sql/001_init.sql` 管理，**应用不会自动建表**，每个新库要手动执行一次：

```bash
# 在服务器上（把仓库里的 SQL 传上去后执行）
scp backend/sql/001_init.sql root@服务器IP:/opt/pg/
docker exec -i pg psql -U postgres -d full_coding_dev < /opt/pg/001_init.sql
```

也可以在本机装过 psql 的前提下，直接走隧道执行 `psql $env:DATABASE_URL -f backend\sql\001_init.sql`。

4. 安装依赖并启动：

```powershell
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

启动时会自检：连不上库、或表还没建，都会在启动阶段直接报错退出。

## 环境区分

- 本地：`backend/.env` 指向 `full_coding_dev`
- 线上：在服务器设置环境变量 `DATABASE_URL=...full_coding...`；`load_dotenv` 不覆盖已存在的变量，所以真实环境变量优先，`.env` 只在本地生效
- 正式库同样需要执行过一次 `sql/001_init.sql`（当前已就位、0 行）

## 表结构管理

- `sql/001_init.sql` 是结构的唯一真源，表、索引、约束都写在那里
- 应用启动只做 `to_regclass` 检查，不建表、不改表，因此运行账号可以只给 DML 权限
- 后续改结构时**新增** `002_xxx.sql`，不要修改 `001_init.sql`：已执行过的库不会重跑它
- SQL 文件里是裸 `CREATE TABLE`，重复执行会报 `already exists`，正说明已建好
- 文件头是纯 ASCII 且在 `SET client_encoding` 之前不含非 ASCII 字符，容器 locale 不是 UTF-8 也不会乱码

## 说明

- 连接串只认环境变量 `DATABASE_URL`
- 连接池 `min_size=1, max_size=5`，避免每个请求都重新握手（远程库上这一步开销明显）
- 记录字段：`province`、`city`、`place`、`visitedMonth`（`YYYY-MM`）、`category`、`rating`（1–5，可空）、`note`
- 表结构：`visits`，主键 `id` 为 `bigint identity`，`visited_month` 为 `char(7)`，时间字段为 `timestamptz`
- 隧道断开或数据库重启时接口返回 503，不会抛 500

## 从 SQLite 搬迁历史数据

旧库 `backend/data/visits.db` 里的记录用一次性脚本导入（**先执行 `sql/001_init.sql` 建好表**，脚本不建表）：

```powershell
uv run python scripts/migrate_sqlite_to_pg.py
```

- 目标是 `.env` 里的库，本地跑就是 `full_coding_dev`
- 按 `id` 幂等（`ON CONFLICT (id) DO NOTHING`），可重复运行
- 导入后会把自增序列重置到当前最大 id，之后新增记录不会撞主键
- 旧库里没有时区的时间字符串按 `Asia/Shanghai` 解释
- 确认数据无误后可删除 `backend/data/visits.db`
