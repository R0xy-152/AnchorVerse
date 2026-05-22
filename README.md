# AnchorVerse

浏览器原生的 3D 多人社交空间 — 零安装，打开链接即可进入。

**核心体验：**
- 多人 3D 世界实时交互
- 桌面游戏（国际象棋、卡牌、骰子）
- AI 自然语言生成 3D 物件
- 语音聊天 + 文字聊天
- 6 种世界模板

**技术栈：** Three.js + FastAPI + WebSocket + SQLite

## 快速启动

```bash
pip install -r requirements.txt
python main.py
# 打开 http://localhost:8002
```

设置 `AI_API_KEY`、`AI_API_BASE`、`AI_MODEL` 环境变量以启用 AI 物件生成。
