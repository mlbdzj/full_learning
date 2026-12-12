"""DeepSeek 余额查询。

API Key 只放在后端环境变量 `DEEPSEEK_API_KEY`（本地写 backend/.env，不入库），
前端只调 /api/balance，浏览器里拿不到 key。
"""

import os
from pathlib import Path

import httpx
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

BALANCE_URL = "https://api.deepseek.com/user/balance"
TIMEOUT_SECONDS = 10.0


class DeepSeekError(Exception):
    """配置或上游问题，由路由转成对应的 HTTP 响应。"""

    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


def get_balance() -> dict:
    api_key = os.environ.get("DEEPSEEK_API_KEY", "").strip()
    if not api_key:
        raise DeepSeekError(
            503, "未配置 DEEPSEEK_API_KEY：请在 backend/.env 里填写后重启后端"
        )

    try:
        response = httpx.get(
            BALANCE_URL,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Accept": "application/json",
            },
            timeout=TIMEOUT_SECONDS,
        )
    except httpx.HTTPError:
        raise DeepSeekError(504, "请求 DeepSeek 超时或网络不可达") from None

    if response.status_code == 401:
        raise DeepSeekError(502, "DeepSeek 返回 401：API Key 无效")
    if response.status_code != 200:
        raise DeepSeekError(502, f"DeepSeek 接口返回 {response.status_code}")

    return response.json()
