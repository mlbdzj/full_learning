# full_learning

TS + React 学习项目。当前功能：**人生轨迹地图** —— 在中国地图上点亮去过的省份和城市，记录地点、城市、到访月份、分类、评分和笔记。

## 结构

- `frontend`：React 19 + TypeScript + Vite + ECharts，渲染中国省级行政区地图
- `backend`：FastAPI + PostgreSQL（psycopg 3 连接池），持久化足迹记录

## 本地启动

### 1. 后端

```powershell
cd backend
Copy-Item .env.example .env      # 第一次运行时，填写真实连接串
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

- 数据保存在 PostgreSQL：本地开发连测试库 `full_coding_dev`，线上用环境变量指向正式库 `full_coding`
- 连接串只认 `DATABASE_URL`（本地写在 `backend/.env`，不入库）
- `DEEPSEEK_API_KEY` 也只放 `backend/.env`；前端余额卡片走 `GET /api/balance`，浏览器里没有密钥
- 表结构由 `backend/sql/001_init.sql` 管理，需手动执行一次；应用不会自动建表
- 连不上数据库或表不存在时，启动阶段直接报错，不会带病运行
- 接口文档：http://127.0.0.1:8000/docs

### 2. 前端

```powershell
cd frontend
npm install
npm run dev
```

打开 http://localhost:5173 ；`/api` 请求由 Vite 代理到 `127.0.0.1:8000`。

## 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/visits` | 全部记录，按到访月份倒序 |
| POST | `/api/visits` | 新增记录 |
| PATCH | `/api/visits/{id}` | 修改记录 |
| DELETE | `/api/visits/{id}` | 删除记录 |
| GET | `/api/balance` | 代理 DeepSeek 余额查询（API Key 只在后端 `.env`） |

## 地图数据

- `frontend/public/china.json`：省级边界，来自阿里云 DataV GeoAtlas（`http://geo.datav.aliyun.com/areas_v3/bound/100000_full.json`），随项目加载，运行时不访问外网。
- `frontend/src/data/cities.json`：全国 370 个市级单位的名称、adcode 和中心坐标，由 DataV 各省市级数据整理生成，用于地图上的城市圆点。

以上数据仅用于个人学习；若要公开上线，请换用带审图号的合规地图数据。

- `frontend/`：Vite + React + TypeScript
- `backend/`：Python（uv 管理）

前端运行方式见 [frontend/README.md](frontend/README.md)。

