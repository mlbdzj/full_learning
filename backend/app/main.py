from contextlib import asynccontextmanager
from typing import AsyncIterator

import psycopg
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from psycopg_pool import PoolTimeout

from . import db, deepseek
from .schemas import VisitCreate, VisitOut, VisitUpdate


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    db.open_pool()
    try:
        db.check_ready()
        yield
    finally:
        db.close_pool()


app = FastAPI(title="人生轨迹地图 API", lifespan=lifespan)


@app.exception_handler(psycopg.OperationalError)
@app.exception_handler(PoolTimeout)
async def database_unavailable(
    _: Request, __: Exception
) -> JSONResponse:
    """隧道断开、池耗尽或数据库重启时返回 503，而不是抛成 500。"""
    return JSONResponse(
        status_code=503, content={"detail": "数据库暂时不可用，请稍后重试"}
    )


@app.get("/api/visits", response_model=list[VisitOut])
def list_visits() -> list[dict]:
    return db.list_visits()


@app.post("/api/visits", response_model=VisitOut, status_code=201)
def create_visit(payload: VisitCreate) -> dict:
    return db.create_visit(payload.model_dump())


@app.patch("/api/visits/{visit_id}", response_model=VisitOut)
def update_visit(visit_id: int, payload: VisitUpdate) -> dict:
    values = payload.model_dump(exclude_unset=True)
    # 其余字段不允许被显式置空，只有评分可以清空。
    values = {
        key: value
        for key, value in values.items()
        if value is not None or key == "rating"
    }
    visit = db.update_visit(visit_id, values)
    if visit is None:
        raise HTTPException(status_code=404, detail="记录不存在")
    return visit


@app.delete("/api/visits/{visit_id}", status_code=204)
def delete_visit(visit_id: int) -> Response:
    if not db.delete_visit(visit_id):
        raise HTTPException(status_code=404, detail="记录不存在")
    return Response(status_code=204)


@app.get("/api/balance")
def get_balance() -> dict:
    """代理 DeepSeek 余额查询，key 只留在后端。"""
    try:
        return deepseek.get_balance()
    except deepseek.DeepSeekError as error:
        raise HTTPException(status_code=error.status_code, detail=error.detail) from error
