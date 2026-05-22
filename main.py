"""
AnchorVerse — 多人 3D 社交空间
FastAPI 后端: WebSocket 房间 + AI 物件生成 + 世界模板
"""
import sys
from fastapi import FastAPI, HTTPException, WebSocket
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

from app.config import DATABASE_URL
from app.database import (
    init_db, seed_world_templates, list_world_templates, get_world_template,
)
from app.room_manager import (
    handle_room_ws, create_room, get_room_info, list_active_rooms,
)
from app.ai_generator import generate_object

# ── 初始化数据库 ──────────────────────────────────────────
init_db()
seed_world_templates()

# ── FastAPI App ───────────────────────────────────────────
app = FastAPI(title="AnchorVerse API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── 静态文件 ──────────────────────────────────────────────
app.mount("/static", StaticFiles(directory="static", html=True), name="static")


# ── Pydantic 模型 ─────────────────────────────────────────

class AIGenerateRequest(BaseModel):
    prompt: str


class CreateRoomRequest(BaseModel):
    scene_id: str = "default"
    display_name: str = "Host"
    max_users: int = 32
    world_template: str = "floating_island"


# 简单的内存限流
_rate_limits: dict[str, list[float]] = {}


# ── 首页 ──────────────────────────────────────────────────
@app.get("/")
async def root():
    return RedirectResponse("/static/multiplayer/world.html")


@app.get("/health")
async def health():
    return {"status": "ok", "platform": sys.platform}


# ── AI 物件生成 ───────────────────────────────────────────

@app.post("/api/ai/generate", summary="AI 生成 3D 物件")
async def api_ai_generate(req: AIGenerateRequest, request=None):
    """自然语言 → LLM 生成 Three.js 代码"""
    from datetime import datetime

    # IP 限流: 每分钟最多 10 次
    if request:
        ip = request.client.host if request.client else "unknown"
        now = datetime.now().timestamp()
        timestamps = _rate_limits.get(ip, [])
        timestamps = [t for t in timestamps if now - t < 60]
        if len(timestamps) >= 10:
            raise HTTPException(status_code=429, detail="请求过于频繁，请稍后再试")
        timestamps.append(now)
        _rate_limits[ip] = timestamps

    try:
        result = await generate_object(req.prompt)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI 生成失败: {str(e)}")

    return result


# ── 多人房间 API ──────────────────────────────────────────

@app.websocket("/ws/room/{room_id}")
async def room_websocket(websocket: WebSocket, room_id: str):
    await handle_room_ws(websocket, room_id)


@app.post("/api/rooms", summary="创建多人房间")
async def api_create_room(req: CreateRoomRequest):
    room_id = create_room(req.scene_id, req.world_template)
    return {
        "room_id": room_id,
        "ws_url": f"/ws/room/{room_id}",
        "scene_id": req.scene_id,
        "world_template": req.world_template,
        "share_url": f"/static/multiplayer/world.html?room={room_id}",
    }


@app.get("/api/rooms", summary="活跃房间列表")
async def api_list_rooms():
    return {"rooms": list_active_rooms()}


@app.get("/api/rooms/{room_id}", summary="房间详情")
async def api_get_room(room_id: str):
    info = get_room_info(room_id)
    if not info:
        raise HTTPException(status_code=404, detail="房间不存在或已关闭")
    return info


@app.delete("/api/rooms/{room_id}", summary="关闭房间")
async def api_delete_room(room_id: str):
    from app.room_manager import ROOMS
    room = ROOMS.pop(room_id, None)
    if not room:
        raise HTTPException(status_code=404, detail="房间不存在")
    return {"message": "房间已关闭"}


# ── 世界模板 API ──────────────────────────────────────────

@app.get("/api/world-templates", summary="世界模板列表")
async def api_list_world_templates(category: str = None):
    return {"templates": list_world_templates(category)}


@app.get("/api/world-templates/{template_id}", summary="世界模板详情")
async def api_get_world_template(template_id: str):
    tpl = get_world_template(template_id)
    if not tpl:
        raise HTTPException(status_code=404, detail="模板不存在")
    return tpl


# ── 运行 ──────────────────────────────────────────────────
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8002, reload=True)
