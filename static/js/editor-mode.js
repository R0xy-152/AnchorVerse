/**
 * AnchorVerse — 第一人称编辑器
 * 物件拾取 / 放置 / 删除 + 物品栏 UI + AI 生成
 */
import * as THREE from 'three';
import { generateFromPrompt } from './ai-generator.js';
import { executeAICode } from './ai-sandbox.js';
import { OBJECT_LIBRARY } from './object-library.js';
import { AssetLibrary } from './asset-library.js';

// ── 编辑器 ────────────────────────────────────────────────

class EditorMode {
    constructor(scene, camera, renderer, onPlace, onRemove, onMove) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
        this._onPlace = onPlace;     // (assetKey, position, rotation, objId) => WS
        this._onRemove = onRemove;   // (objId) => WS
        this._onMove = onMove;       // (objId, position, rotation) => WS

        this.active = false;
        this.selectedAsset = 'cube_default';

        /** 场景中的物件 Map: objId -> THREE.Group */
        this.placedObjects = new Map();

        /** 半透明预览体 */
        this._ghost = null;
        this._ghostVisible = false;

        /** Raycaster */
        this._raycaster = new THREE.Raycaster();
        this._raycaster.far = 15;

        /** 鼠标 */
        this._mouse = new THREE.Vector2(0, 0);

        /** 物品栏 */
        this._inventoryEl = null;
        this._inventoryVisible = false;

        /** 抓取模式 */
        this._grabActive = false;
        this._grabbedObj = null;
        this._grabbedObjId = null;
        this._grabDistance = 3;
        this._grabHighlight = null;   // 高亮环
        this._projIndicator = null;  // 地面投影指示器

        this._initGhost();
        this._initProjIndicator();
        this._initMouse();
    }

    // ── 公共 API ──────────────────────────────────────────

    /** 切换编辑模式 */
    toggle() {
        this.active = !this.active;
        if (this.active) {
            this._inventoryVisible = true;
            this._renderInventory();
        } else {
            this._inventoryVisible = false;
            if (this._inventoryEl) this._inventoryEl.style.display = 'none';
            if (this._ghost) this._ghost.visible = false;
        }
        return this.active;
    }

    /** 远程收到物件放置 */
    addRemoteObject(objId, assetKey, position, rotation) {
        const mesh = this._createObjectMesh(assetKey);
        mesh.position.set(position[0], position[1], position[2]);
        if (rotation) mesh.quaternion.set(rotation[0], rotation[1], rotation[2], rotation[3]);
        this.scene.add(mesh);
        this.placedObjects.set(objId, mesh);
    }

    /** 远程收到物件删除 */
    removeRemoteObject(objId) {
        const obj = this.placedObjects.get(objId);
        if (obj) {
            this.scene.remove(obj);
            obj.traverse(c => {
                if (c.geometry && c.geometry !== this._sharedGeom(c.geometry)) c.geometry.dispose();
                if (c.material) c.material.dispose();
            });
            this.placedObjects.delete(objId);
        }
    }

    /** 获取当前选中物件信息 */
    get selectedAssetInfo() {
        return OBJECT_LIBRARY.find(o => o.key === this.selectedAsset);
    }

    /** 每帧调用 */
    tick() {
        // 抓取模式处理
        if (this._grabActive) {
            this._tickGrab();
            return;
        }

        if (!this.active || !this._ghost) return;

        this._raycaster.setFromCamera(this._mouse, this.camera);
        const allTargets = [];
        for (const [, obj] of this.placedObjects) {
            allTargets.push(obj);
        }

        const hits = this._raycaster.intersectObjects(allTargets, true);
        if (hits.length > 0 && hits[0].distance < 10) {
            const point = hits[0].point;
            const normal = hits[0].face.normal.clone();
            normal.transformDirection(hits[0].object.matrixWorld);

            // 表面吸附
            this._ghost.position.copy(point).addScaledVector(normal, 0.1);
            this._ghost.visible = true;
            this._ghostVisible = true;
        } else {
            // 悬浮在远处
            const dir = new THREE.Vector3();
            this.camera.getWorldDirection(dir);
            this._ghost.position.copy(this.camera.position).addScaledVector(dir, 2.5);
            this._ghost.visible = true;
            this._ghostVisible = true;
        }
    }

    /** 点击放置物件 */
    placeSelected() {
        if (!this.active || !this._ghost || !this._ghostVisible) return null;

        const objId = 'obj_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
        const position = this._ghost.position.clone();
        const rotation = this._ghost.quaternion.clone();

        const mesh = this._createObjectMesh(this.selectedAsset);
        mesh.position.copy(position);
        mesh.quaternion.copy(rotation);
        this.scene.add(mesh);
        this.placedObjects.set(objId, mesh);

        if (this._onPlace) {
            this._onPlace(this.selectedAsset, position.toArray(), rotation.toArray(), objId);
        }
        return objId;
    }

    /** 删除被指向的物件 */
    removePointed() {
        if (!this.active) return;
        this._raycaster.setFromCamera(this._mouse, this.camera);
        const allTargets = [];
        for (const [id, obj] of this.placedObjects) {
            allTargets.push(obj);
        }
        const hits = this._raycaster.intersectObjects(allTargets, true);
        if (hits.length > 0 && hits[0].distance < 10) {
            // 找到根节点
            let root = hits[0].object;
            while (root.parent && root.parent !== this.scene) {
                root = root.parent;
            }
            // 找到对应的 objId
            for (const [id, obj] of this.placedObjects) {
                if (obj === root) {
                    this.scene.remove(obj);
                    obj.traverse(c => {
                        if (c.geometry && c.geometry !== this._sharedGeom(c.geometry)) c.geometry.dispose();
                        if (c.material) c.material.dispose();
                    });
                    this.placedObjects.delete(id);
                    if (this._onRemove) this._onRemove(id);
                    return id;
                }
            }
        }
        return null;
    }

    // ── 抓取模式 ──────────────────────────────────────────

    /** 切换抓取模式 */
    grabToggle() {
        if (this._grabActive) {
            this._endGrab();
            this._clearGrabHighlight();
            this._grabActive = false;
            return false;
        }
        this._grabActive = true;
        if (this._inventoryEl) this._inventoryEl.style.display = 'none';
        if (this._ghost) this._ghost.visible = false;
        this.active = false;
        return true;
    }

    /** 旋转已抓取的物件（默认 45°，支持任意角度） */
    rotateGrabbed(angleDeg) {
        if (!this._grabbedObj) return;
        const deg = angleDeg !== undefined ? angleDeg : 45;
        const euler = new THREE.Euler(0, deg * Math.PI / 180, 0);
        const rot = new THREE.Quaternion().setFromEuler(euler);
        this._grabbedObj.quaternion.premultiply(rot);
        if (this._onMove && this._grabbedObjId) {
            this._onMove(this._grabbedObjId,
                this._grabbedObj.position.toArray(),
                this._grabbedObj.quaternion.toArray());
        }
    }

    /** 每帧处理抓取 */
    _tickGrab() {
        if (!this._grabActive) return;

        this._raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);

        if (this._grabbedObj) {
            // 正在抓取 → 物件跟随准星位置
            const target = new THREE.Vector3();
            this.camera.getWorldDirection(target);
            target.multiplyScalar(this._grabDistance);
            target.add(this.camera.position);
            this._grabbedObj.position.copy(target);
            this._updateProjIndicator();
        } else {
            // 未抓取 → 高亮可抓取物件
            if (this._projIndicator) this._projIndicator.visible = false;

            const allTargets = [];
            for (const [, obj] of this.placedObjects) allTargets.push(obj);
            const hits = this._raycaster.intersectObjects(allTargets, true);

            if (hits.length > 0 && hits[0].distance < 10) {
                let root = hits[0].object;
                while (root.parent && root.parent !== this.scene) root = root.parent;
                this._highlightGrabTarget(root);
            } else {
                this._clearGrabHighlight();
            }
        }
    }

    /** 点击时抓取/释放物件 */
    grabClick(button) {
        if (!this._grabActive) return false;

        if (this._grabbedObj) {
            // 释放物件
            if (button === 0) {
                this._endGrab();
                return true;
            }
            return false;
        }

        // 尝试抓取被准星指向的物件
        if (button === 0) {
            this._raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
            const allTargets = [];
            for (const [id, obj] of this.placedObjects) allTargets.push(obj);
            const hits = this._raycaster.intersectObjects(allTargets, true);

            if (hits.length > 0 && hits[0].distance < 10) {
                let root = hits[0].object;
                while (root.parent && root.parent !== this.scene) root = root.parent;
                for (const [id, obj] of this.placedObjects) {
                    if (obj === root) {
                        this._startGrab(id, obj);
                        this._clearGrabHighlight();
                        return true;
                    }
                }
            }
        }
        return false;
    }

    get isGrabbing() { return this._grabbedObj !== null; }
    get grabActive() { return this._grabActive; }

    // ── 内部: 抓取 ──────────────────────────────────────

    _startGrab(objId, obj) {
        this._grabbedObj = obj;
        this._grabbedObjId = objId;
        this._grabDistance = this.camera.position.distanceTo(obj.position);

        // 添加高亮
        obj.traverse(c => {
            if (c.isMesh && c.material.emissive) {
                c.userData._origEmissive = c.material.emissive.getHex();
                c.userData._origEmissiveIntensity = c.material.emissiveIntensity;
                c.material.emissive = new THREE.Color(0x7c3aed);
                c.material.emissiveIntensity = 0.5;
            }
        });
    }

    _endGrab() {
        if (!this._grabbedObj) return;

        // 移除高亮
        this._grabbedObj.traverse(c => {
            if (c.isMesh && c.userData._origEmissive !== undefined) {
                c.material.emissive = new THREE.Color(c.userData._origEmissive);
                c.material.emissiveIntensity = c.userData._origEmissiveIntensity;
            }
        });

        // 通知位置变更
        if (this._onMove && this._grabbedObjId) {
            this._onMove(this._grabbedObjId,
                this._grabbedObj.position.toArray(),
                this._grabbedObj.quaternion.toArray());
        }

        this._grabbedObj = null;
        this._grabbedObjId = null;
        if (this._projIndicator) this._projIndicator.visible = false;
    }

    _highlightGrabTarget(root) {
        if (this._grabHighlight === root) return;
        this._clearGrabHighlight();
        this._grabHighlight = root;

        root.traverse(c => {
            if (c.isMesh && c.material.emissive) {
                c.userData._origEmissive2 = c.material.emissive.getHex();
                c.material.emissive = new THREE.Color(0x4488ff);
                c.material.emissiveIntensity = 0.3;
            }
        });
    }

    _clearGrabHighlight() {
        if (!this._grabHighlight) return;
        this._grabHighlight.traverse(c => {
            if (c.isMesh && c.userData._origEmissive2 !== undefined) {
                c.material.emissive = new THREE.Color(c.userData._origEmissive2);
                c.material.emissiveIntensity = c.material.emissiveIntensity || 0;
            }
        });
        this._grabHighlight = null;
    }

    // ── 内部 ──────────────────────────────────────────────

    _initGhost() {
        const geom = new THREE.BoxGeometry(0.3, 0.3, 0.3);
        const mat = new THREE.MeshBasicMaterial({
            color: 0x7c3aed,
            transparent: true,
            opacity: 0.4,
            depthTest: true,
            depthWrite: false,
        });
        this._ghost = new THREE.Mesh(geom, mat);
        this._ghost.visible = false;
        this.scene.add(this._ghost);
    }

    _initProjIndicator() {
        const geom = new THREE.RingGeometry(0.08, 0.12, 32);
        const mat = new THREE.MeshBasicMaterial({
            color: 0x4ade80,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.7,
            depthTest: true,
            depthWrite: false,
        });
        this._projIndicator = new THREE.Mesh(geom, mat);
        this._projIndicator.rotation.x = -Math.PI / 2; // 平放地面
        this._projIndicator.visible = false;
        this.scene.add(this._projIndicator);
    }

    /** 更新抓取时的地面投影指示器 */
    _updateProjIndicator() {
        if (!this._grabbedObj || !this._projIndicator) return;

        const objPos = this._grabbedObj.position.clone();

        // 计算物件底部：用包围盒估算半高
        const bbox = new THREE.Box3().setFromObject(this._grabbedObj);
        const halfHeight = (bbox.max.y - bbox.min.y) / 2;
        const bottomY = objPos.y - halfHeight;

        // 向下射线检测
        const down = new THREE.Vector3(0, -1, 0);
        this._raycaster.set(objPos, down);
        this._raycaster.far = 20;

        // 检测场景中所有物件 + 地面
        const targets = [];
        for (const [, obj] of this.placedObjects) {
            if (obj !== this._grabbedObj) targets.push(obj);
        }
        // 也检测场景中的静态网格（地面、桌子等）
        this.scene.traverse(c => {
            if (c.isMesh && !targets.includes(c) && c !== this._projIndicator) {
                // 排除被抓取物件及其子节点
                let isGrabbedChild = false;
                this._grabbedObj.traverse(gc => { if (gc === c) isGrabbedChild = true; });
                if (!isGrabbedChild) targets.push(c);
            }
        });

        const hits = this._raycaster.intersectObjects(targets, false);
        this._projIndicator.visible = false;

        if (hits.length > 0) {
            const hit = hits[0];
            const hitY = hit.point.y;

            this._projIndicator.position.copy(hit.point);
            this._projIndicator.position.y += 0.005; // 微偏移避免 z-fighting
            this._projIndicator.visible = true;

            // 颜色：底部高于地面 10cm+ 为悬空(黄)，贴近为落地(绿)，低于地面为穿模(红)
            const gap = bottomY - hitY;
            if (gap < -0.02) {
                this._projIndicator.material.color.set(0xef4444); // 红 — 穿模
                this._projIndicator.material.opacity = 0.9;
            } else if (gap > 0.1) {
                this._projIndicator.material.color.set(0xf59e0b); // 黄 — 悬空
                this._projIndicator.material.opacity = 0.5;
            } else {
                this._projIndicator.material.color.set(0x4ade80); // 绿 — 贴合
                this._projIndicator.material.opacity = 0.8;
            }
        }
    }

    _updateGhostShape() {
        const info = OBJECT_LIBRARY.find(o => o.key === this.selectedAsset);
        if (!info || !this._ghost) return;
        // 简化：用包围盒更新 ghost
        this._ghost.geometry.dispose();
        this._ghost.geometry = info.geom();
    }

    _initMouse() {
        window.addEventListener('mousemove', (e) => {
            this._mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this._mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        });
    }

    _createObjectMesh(assetKey) {
        const info = OBJECT_LIBRARY.find(o => o.key === assetKey);
        if (!info) {
            return new THREE.Mesh(
                new THREE.BoxGeometry(0.3, 0.3, 0.3),
                new THREE.MeshStandardMaterial({ color: 0xcccccc })
            );
        }
        const geom = info.geom();
        const color = new THREE.Color(info.color);
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.1 });
        return new THREE.Mesh(geom, mat);
    }

    _renderInventory() {
        if (!this._inventoryEl) {
            const el = document.createElement('div');
            el.id = 'inventory-panel';
            document.body.appendChild(el);
            this._inventoryEl = el;
        }

        const categories = [...new Set(OBJECT_LIBRARY.map(o => o.cat))];
        let html = `
            <style>
                #inventory-panel {
                    position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%);
                    background: rgba(0,0,0,0.85); border-radius: 12px; padding: 12px;
                    z-index: 101; max-width: 90vw; display: none;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                    border: 1px solid rgba(255,255,255,0.1);
                }
                #inventory-panel .inv-cat { color: #666; font-size: 11px; text-transform: uppercase; margin: 4px 0 2px; }
                #inventory-panel .inv-grid { display: flex; flex-wrap: wrap; gap: 4px; }
                .inv-btn {
                    padding: 6px 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.15);
                    cursor: pointer; font-size: 12px; color: #ccc; background: rgba(255,255,255,0.05);
                    white-space: nowrap; transition: all 0.1s;
                }
                .inv-btn:hover { background: rgba(124,58,237,0.3); border-color: #7c3aed; }
                .inv-btn.selected { background: #7c3aed; color: #fff; border-color: #7c3aed; }
                #ai-gen-row {
                    display: flex; gap: 6px; margin-bottom: 10px;
                    padding-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.08);
                }
                #ai-prompt-input {
                    flex: 1; padding: 8px 10px; border-radius: 6px;
                    border: 1px solid #7c3aed; background: rgba(0,0,0,0.4);
                    color: #fff; font-size: 12px; outline: none;
                }
                #ai-prompt-input::placeholder { color: #666; }
                #ai-gen-btn {
                    padding: 8px 14px; border-radius: 6px; border: none;
                    background: #7c3aed; color: #fff; font-size: 12px; font-weight: 600;
                    cursor: pointer; white-space: nowrap;
                }
                #ai-gen-btn:hover { background: #6d28d9; }
                #ai-gen-btn:disabled { background: #444; cursor: default; }
            </style>
            <div id="ai-gen-row">
                <input id="ai-prompt-input" placeholder="🤖 AI: 描述想要的物件... (如: 红木圆桌)">
                <button id="ai-gen-btn">生成</button>
            </div>
        `;

        for (const cat of categories) {
            const items = OBJECT_LIBRARY.filter(o => o.cat === cat);
            html += `<div class="inv-cat">${cat}</div><div class="inv-grid">`;
            for (const item of items) {
                const sel = item.key === this.selectedAsset ? ' selected' : '';
                html += `<button class="inv-btn${sel}" data-key="${item.key}" title="${item.name}">${item.name}</button>`;
            }
            html += '</div>';
        }

        this._inventoryEl.innerHTML = html;

        // 绑定物件选择
        this._inventoryEl.querySelectorAll('.inv-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectedAsset = btn.dataset.key;
                this._updateGhostShape();
                this._renderInventory();
            });
        });

        // AI 生成按钮
        const aiBtn = this._inventoryEl.querySelector('#ai-gen-btn');
        const aiInput = this._inventoryEl.querySelector('#ai-prompt-input');
        if (aiBtn && aiInput) {
            const doGen = async () => {
                const prompt = aiInput.value.trim();
                if (!prompt) return;
                aiBtn.disabled = true;
                aiBtn.textContent = '...';
                try {
                    const resp = await fetch('/api/ai/generate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ prompt }),
                    });
                    if (resp.ok) {
                        const data = await resp.json();
                        const group = executeAICode(data.code);
                        this._placeAIGenerated({ group, name: data.name, color: data.color });
                        const lib = new AssetLibrary();
                        lib.save(data.name || prompt, data.code, prompt, data.color);
                    } else {
                        throw new Error('API 失败');
                    }
                } catch (e) {
                    console.warn('AI API 不可用，使用本地生成:', e.message);
                    try {
                        const result = generateFromPrompt(prompt);
                        this._placeAIGenerated(result);
                    } catch (e2) {
                        console.error('AI 生成失败:', e2);
                    }
                }
                aiBtn.disabled = false;
                aiBtn.textContent = '生成';
                aiInput.value = '';
            };
            aiBtn.addEventListener('click', doGen);
            aiInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { e.preventDefault(); doGen(); }
                e.stopPropagation();
            });
        }

        this._inventoryEl.style.display = this._inventoryVisible ? 'block' : 'none';
    }

    /** 放置 AI 生成的物件到场景中 */
    _placeAIGenerated(result) {
        if (!result || !result.group) return null;

        const objId = 'ai_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
        const group = result.group;

        // 放在玩家前方
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        group.position.copy(this.camera.position).addScaledVector(dir, 3);
        group.position.y = this.camera.position.y - 0.5;

        // 设置阴影
        group.traverse(c => {
            if (c.isMesh) {
                c.castShadow = true;
                c.receiveShadow = true;
            }
        });

        this.scene.add(group);
        this.placedObjects.set(objId, group);

        // 用 "ai:" 前缀 + code 字段让远程客户端精确重建
        const assetKey = 'ai:' + (result.name || 'object');
        if (this._onPlace) {
            // 通过 callback 的额外参数传递 code（world.html 负责拼装消息）
            this._onPlace(assetKey, group.position.toArray(), group.quaternion.toArray(), objId, result.code || '');
        }

        return objId;
    }

    _sharedGeom(geom) {
        // 判断是否与其他物件共享的几何体（预置库共享）
        return false; // 简化处理
    }
}

export { EditorMode };
