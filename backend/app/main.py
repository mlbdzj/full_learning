from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException, Response

from . import db
from .schemas import VisitCreate, VisitOut, VisitUpdate


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    db.init_db()
    yield


app = FastAPI(title="人生轨迹地图 API", lifespan=lifespan)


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
