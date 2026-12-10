from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

Category = Literal["旅行", "出差", "探亲", "其他"]
Month = Annotated[str, Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")]


class VisitBase(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    province: str = Field(min_length=1, max_length=30)
    city: str = Field(default="", max_length=30)
    place: str = Field(min_length=1, max_length=50)
    visited_month: Month
    category: Category = "旅行"
    rating: Annotated[int, Field(ge=1, le=5)] | None = None
    note: str = Field(default="", max_length=2000)


class VisitCreate(VisitBase):
    city: str = Field(min_length=1, max_length=30)


class VisitUpdate(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    province: str | None = Field(default=None, min_length=1, max_length=30)
    city: str | None = Field(default=None, min_length=1, max_length=30)
    place: str | None = Field(default=None, min_length=1, max_length=50)
    visited_month: Month | None = None
    category: Category | None = None
    rating: Annotated[int, Field(ge=1, le=5)] | None = None
    note: str | None = Field(default=None, max_length=2000)


class VisitOut(VisitBase):
    id: int
    # 数据库返回 timestamptz，序列化成带时区的 ISO 8601 字符串。
    created_at: datetime
    updated_at: datetime
