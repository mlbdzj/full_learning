"""把 backend/data/visits.db（SQLite）里的历史记录搬到 PostgreSQL。

目标表需先用 backend/sql/001_init.sql 建好，脚本不建表。

用法（在 backend 目录下，确保 .env 的 DATABASE_URL 指向目标库）：

    uv run python scripts/migrate_sqlite_to_pg.py
    uv run python scripts/migrate_sqlite_to_pg.py --source data/visits.db

按 id 幂等（ON CONFLICT DO NOTHING），可重复运行；导入后会把自增序列
重置到当前最大 id，避免后续新增记录撞主键。
"""

import argparse
import sqlite3
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app import db  # noqa: E402  sys.path 处理之后再导入

LOCAL_TZ = ZoneInfo("Asia/Shanghai")

COLUMNS = (
    "id",
    "province",
    "city",
    "place",
    "visited_month",
    "category",
    "rating",
    "note",
    "created_at",
    "updated_at",
)

INSERT_SQL = (
    f"INSERT INTO visits ({', '.join(COLUMNS)}) "
    f"VALUES ({', '.join(['%s'] * len(COLUMNS))}) "
    "ON CONFLICT (id) DO NOTHING"
)


def _to_datetime(value: str | None) -> datetime | None:
    """旧库里是没带时区的本地时间字符串，补上 +08:00。"""
    if not value:
        return None
    parsed = datetime.fromisoformat(value)
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=LOCAL_TZ)


def _load_rows(source: Path) -> list[tuple]:
    sqlite_connection = sqlite3.connect(source)
    sqlite_connection.row_factory = sqlite3.Row
    try:
        records = [
            dict(row)
            for row in sqlite_connection.execute("SELECT * FROM visits ORDER BY id")
        ]
    finally:
        sqlite_connection.close()

    rows = []
    for record in records:
        rows.append(
            tuple(
                _to_datetime(record[column])
                if column in ("created_at", "updated_at")
                else record[column]
                for column in COLUMNS
            )
        )
    return rows


def main() -> int:
    parser = argparse.ArgumentParser(description="SQLite visits -> PostgreSQL 迁移")
    parser.add_argument("--source", default=str(BACKEND_DIR / "data" / "visits.db"))
    args = parser.parse_args()

    source = Path(args.source)
    if not source.exists():
        print(f"找不到源数据库：{source}")
        return 1

    rows = _load_rows(source)
    print(f"从 {source} 读到 {len(rows)} 条记录")

    db.open_pool()
    try:
        try:
            db.check_ready()
        except RuntimeError as exc:
            print(exc)
            return 1

        with db.connection() as conn:
            with conn.cursor() as cursor:
                cursor.executemany(INSERT_SQL, rows)
                cursor.execute(
                    "SELECT setval(pg_get_serial_sequence('visits', 'id'), "
                    "COALESCE((SELECT MAX(id) FROM visits), 1))"
                )
                total = cursor.execute(
                    "SELECT COUNT(*) AS total FROM visits"
                ).fetchone()["total"]
    finally:
        db.close_pool()

    print(f"迁移完成，目标表当前共 {total} 条记录")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
