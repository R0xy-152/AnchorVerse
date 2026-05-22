"""
CineAnchor — AI 物件生成器
LLM 生成 Three.js 代码 → 沙箱执行 → 3D 物件
"""
import os
import re
import json
import logging
import httpx

logger = logging.getLogger(__name__)

AI_API_KEY = os.getenv("AI_API_KEY", "")
AI_API_BASE = os.getenv("AI_API_BASE", "https://api.openai.com/v1")
AI_MODEL = os.getenv("AI_MODEL", "gpt-4o-mini")

SYSTEM_PROMPT = """You are a 3D object generator. Output ONLY valid JavaScript code that creates a THREE.Group.

Rules:
- Define `const group = new THREE.Group()`
- Add Mesh objects using: BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, LatheGeometry, ExtrudeGeometry, TubeGeometry, RingGeometry, IcosahedronGeometry, OctahedronGeometry, DodecahedronGeometry, TetrahedronGeometry, TorusKnotGeometry
- Use MeshStandardMaterial with { color: 0xRRGGBB, roughness: 0.0-1.0, metalness: 0.0-1.0 }
- Use `new THREE.Vector3(x, y, z)` for positions. Use `set()` for multiple axis changes.
- Sizes: small objects ~0.1-0.3, medium ~0.3-0.8, large ~0.8-2.0
- Object bottom should rest at y≈0. Parts stack upward.
- Properly subdivide curved surfaces (2nd arg to SphereGeometry, 3rd arg to CylinderGeometry >= 12)
- Set `castShadow = true` on main meshes
- NO comments. NO markdown fences. NO explanation. JUST the code.
- Output exactly: `const group = new THREE.Group();` followed by mesh/add statements. End with `group;` on last line."""

SAFETY_BLOCKLIST = [
    r'\bfetch\b', r'\bXMLHttpRequest\b', r'\bdocument\b', r'\bwindow\b',
    r'\blocalStorage\b', r'\bsessionStorage\b', r'\bindexedDB\b',
    r'\beval\b', r'\bFunction\b', r'\bimport\b', r'\brequire\b',
    r'\bimportScripts\b', r'\bpostMessage\b', r'\bsetTimeout\b',
    r'\bsetInterval\b', r'\bWebSocket\b', r'\bEventSource\b',
    r'\bcookie\b', r'\blocation\b', r'\bnavigator\b',
    r'\bconstructor\.constructor\b', r'__proto__', r'__defineGetter__',
]


def _is_safe(code: str) -> tuple[bool, str]:
    """检查生成代码是否包含危险模式"""
    for pattern in SAFETY_BLOCKLIST:
        if re.search(pattern, code, re.IGNORECASE):
            return False, f"代码包含禁止模式: {pattern}"
    if len(code) > 8000:
        return False, "代码过长"
    if "THREE.Group" not in code and "new THREE.Group" not in code:
        return False, "代码未创建 THREE.Group"
    return True, ""


async def generate_object(prompt: str) -> dict:
    """调用 LLM 生成 Three.js 物件代码"""
    if not AI_API_KEY:
        raise ValueError("AI_API_KEY 未配置，请在环境变量中设置")

    user_prompt = f"Object: {prompt}"

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{AI_API_BASE}/chat/completions",
            headers={
                "Authorization": f"Bearer {AI_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": AI_MODEL,
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": 0.7,
                "max_tokens": 2048,
            },
        )
        resp.raise_for_status()
        data = resp.json()

    content = data["choices"][0]["message"]["content"].strip()
    logger.info(f"LLM 生成代码 ({len(content)} 字符): {content[:200]}...")

    # 清理 markdown 代码块包装
    if content.startswith("```"):
        content = re.sub(r'^```\w*\n?', '', content)
        content = re.sub(r'\n?```$', '', content)

    # 安全检查
    safe, reason = _is_safe(content)
    if not safe:
        logger.warning(f"代码安全检查失败: {reason}")
        raise ValueError(f"生成的代码未通过安全检查: {reason}")

    # 估算物件颜色（从代码中提取第一个 color: 0xRRGGBB）
    color_match = re.search(r'color:\s*(0x[0-9a-fA-F]{6})', content)
    color = '#' + color_match.group(1)[2:] if color_match else '#8b6914'

    # 生成短名称
    name = prompt[:30]

    return {
        "code": content,
        "name": name,
        "color": color,
    }
