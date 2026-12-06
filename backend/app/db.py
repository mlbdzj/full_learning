import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "visits.db"

INSERT_SQL = """
INSERT INTO visits (province, city, place, visited_month, category, rating, note, created_at, updated_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
"""


def _connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH, timeout=5)
    connection.row_factory = sqlite3.Row
    return connection


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def init_db() -> None:
    with closing(_connect()) as connection, connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS visits (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                province      TEXT    NOT NULL,
                city          TEXT    NOT NULL DEFAULT '',
                place         TEXT    NOT NULL,
                visited_month TEXT    NOT NULL,
                category      TEXT    NOT NULL DEFAULT '旅行',
                rating        INTEGER,
                note          TEXT    NOT NULL DEFAULT '',
                created_at    TEXT    NOT NULL,
                updated_at    TEXT    NOT NULL
            )
            """
        )
        columns = {
            row["name"] for row in connection.execute("PRAGMA table_info(visits)")
        }
        if "city" not in columns:
            connection.execute(
                "ALTER TABLE visits ADD COLUMN city TEXT NOT NULL DEFAULT ''"
            )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_visits_province ON visits(province)"
        )


def get_visit(visit_id: int) -> dict | None:
    with closing(_connect()) as connection:
        row = connection.execute(
            "SELECT * FROM visits WHERE id = ?", (visit_id,)
        ).fetchone()
    return dict(row) if row else None


def list_visits() -> list[dict]:
    with closing(_connect()) as connection:
        rows = connection.execute(
            "SELECT * FROM visits ORDER BY visited_month DESC, id DESC"
        ).fetchall()
    return [dict(row) for row in rows]


def create_visit(values: dict) -> dict:
    now = _now()
    with closing(_connect()) as connection, connection:
        cursor = connection.execute(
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
        )
        visit_id = cursor.lastrowid

    visit = get_visit(visit_id or 0)
    if visit is None:
        raise RuntimeError("创建记录后无法读回")
    return visit


def update_visit(visit_id: int, values: dict) -> dict | None:
    if get_visit(visit_id) is None:
        return None

    if values:
        values = {**values, "updated_at": _now()}
        assignments = ", ".join(f"{column} = ?" for column in values)
        with closing(_connect()) as connection, connection:
            connection.execute(
                f"UPDATE visits SET {assignments} WHERE id = ?",
                (*values.values(), visit_id),
            )

    return get_visit(visit_id)


def delete_visit(visit_id: int) -> bool:
    with closing(_connect()) as connection, connection:
        cursor = connection.execute("DELETE FROM visits WHERE id = ?", (visit_id,))
    return cursor.rowcount > 0
