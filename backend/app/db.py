"""PostgreSQL 数据访问层。

连接串来自环境变量 `DATABASE_URL`，`backend/.env` 只作本地兜底
（`load_dotenv` 默认不覆盖已存在的变量，服务器上的真实环境变量优先）。

表结构由 `backend/sql/*.sql` 人工执行维护，应用不建表、不改表。
"""

import os
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()

INSERT_SQL = """
INSERT INTO visits (province, city, place, visited_month, category, rating, note, created_at, updated_at)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
RETURNING id
"""

_pool: ConnectionPool | None = None


def open_pool(wait_timeout: float = 5.0) -> None:
    """建立连接池并等首个连接可用，连不上就在启动阶段直接失败。"""
    global _pool
    if _pool is not None:
        return
    if not DATABASE_URL:
        raise RuntimeError(
            "缺少 DATABASE_URL：请复制 backend/.env.example 为 backend/.env 并填写连接串，"
            "例如 postgresql://postgres:密码@127.0.0.1:5432/full_coding_dev"
        )
    pool = ConnectionPool(
        DATABASE_URL,
        min_size=1,
        max_size=5,
        timeout=wait_timeout,
        kwargs={"row_factory": dict_row},
        open=True,
    )
    try:
        pool.wait(timeout=wait_timeout)
    except Exception:
        pool.close()
        raise
    _pool = pool


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


@contextmanager
def connection() -> Iterator[psycopg.Connection]:
    """从池里借一个连接，退出时提交（异常则回滚）并归还。"""
    if _pool is None:
        raise RuntimeError("连接池未初始化，请先调用 open_pool()")
    with _pool.connection() as conn:
        yield conn


def _now() -> datetime:
    return datetime.now(timezone.utc)


def check_ready() -> None:
    """启动自检：库能连上、表已建好。

    这里只做检查，不建表；建表见 backend/sql/001_init.sql。
    """
    with connection() as conn:
        row = conn.execute(
            "SELECT to_regclass('public.visits') IS NOT NULL AS ok"
        ).fetchone()
    if not row or not row["ok"]:
        raise RuntimeError("数据表 visits 不存在：请先执行 backend/sql/001_init.sql")


def get_visit(visit_id: int) -> dict | None:
    with connection() as conn:
        row = conn.execute(
            "SELECT * FROM visits WHERE id = %s", (visit_id,)
        ).fetchone()
    return row or None


def list_visits() -> list[dict]:
    with connection() as conn:
        rows = conn.execute(
            "SELECT * FROM visits ORDER BY visited_month DESC, id DESC"
        ).fetchall()
    return rows


def create_visit(values: dict) -> dict:
    now = _now()
    with connection() as conn:
        row = conn.execute(
            INSERT_SQL,
            (
                values["province"],
                values.get("city", ""),
                values["place"],
                values["visited_month"],
                values["category"],
                values["rating"],
                values["note"],
                now,
                now,
            ),
        ).fetchone()

    visit = get_visit(row["id"]) if row else None
    if visit is None:
        raise RuntimeError("创建记录后无法读回")
    return visit


def update_visit(visit_id: int, values: dict) -> dict | None:
    if get_visit(visit_id) is None:
        return None

    if values:
        values = {**values, "updated_at": _now()}
        assignments = ", ".join(f"{column} = %s" for column in values)
        with connection() as conn:
            conn.execute(
                f"UPDATE visits SET {assignments} WHERE id = %s",
                (*values.values(), visit_id),
            )

    return get_visit(visit_id)


def delete_visit(visit_id: int) -> bool:
    with connection() as conn:
        cursor = conn.execute("DELETE FROM visits WHERE id = %s", (visit_id,))
        deleted = cursor.rowcount
    return deleted > 0
