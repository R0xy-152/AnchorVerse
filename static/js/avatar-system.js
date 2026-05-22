/**
 * AnchorVerse — Avatar 系统
 * 胶囊几何体 Avatar + 名字牌 + lerp 插值同步
 * 从 roomState 读取用户数据，只持有 3D 渲染对象
 */
import * as THREE from 'three';
import { roomState } from './room-state.js';

class AvatarSystem {
    constructor(scene) {
        this.scene = scene;
        /** Map: session_id -> { group, nameplate, targetPos, targetRot, color } */
        this.avatars = new Map();
    }

    /** 每帧调用：同步位置 + lerp 插值 + 名字牌朝向相机 */
    tick(camera, delta) {
        const lerpFactor = 1 - Math.exp(-12 * delta);

        // 确保所有远程用户都有 Avatar
        for (const [sid, user] of roomState.users) {
            if (sid === roomState.selfSessionId) continue;
            if (!this.avatars.has(sid)) {
                this._createAvatar(sid, user.displayName, user.color,
                    user.position, user.rotation);
            }
            // 更新位置目标
            const av = this.avatars.get(sid);
            if (av) {
                av.targetPos.set(user.position[0], user.position[1], user.position[2]);
                av.targetRot.set(user.rotation[0], user.rotation[1], user.rotation[2], user.rotation[3]);
                av.animation = user.animation;
            }
        }

        // 移除已离线的用户 Avatar
        for (const [sid] of this.avatars) {
            if (!roomState.users.has(sid)) {
                this._destroyAvatar(sid);
            }
        }

        // 插值渲染
        for (const [sid, data] of this.avatars) {
            data.group.position.lerp(data.targetPos, lerpFactor);
            data.group.quaternion.slerp(data.targetRot, lerpFactor);
            if (data.nameplate) {
                data.nameplate.lookAt(camera.position);
            }
            if (data.animation === 'walk') {
                const bob = Math.sin(performance.now() * 0.008) * 0.04;
                data.group.children[0].position.y = 0.5 + bob;
            }
        }
    }

    // ── 内部 ──────────────────────────────────────────────

    _createAvatar(sessionId, displayName, color, position, rotation) {
        const group = new THREE.Group();

        const bodyGeom = new THREE.CapsuleGeometry(0.2, 0.5, 4, 8);
        const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
        const body = new THREE.Mesh(bodyGeom, bodyMat);
        body.position.y = 0.5;
        body.castShadow = true;
        group.add(body);

        const headGeom = new THREE.SphereGeometry(0.13, 12, 12);
        const headMat = new THREE.MeshStandardMaterial({ color: 0xffccaa, roughness: 0.5 });
        const head = new THREE.Mesh(headGeom, headMat);
        head.position.y = 0.95;
        head.castShadow = true;
        group.add(head);

        const noseGeom = new THREE.ConeGeometry(0.04, 0.08, 4);
        const noseMat = new THREE.MeshBasicMaterial({ color: 0xff6b6b });
        const nose = new THREE.Mesh(noseGeom, noseMat);
        nose.position.set(0, 0.97, -0.13);
        nose.rotation.x = Math.PI / 2;
        group.add(nose);

        const nameplate = this._makeNameplate(displayName);
        nameplate.position.y = 1.25;
        group.add(nameplate);

        if (position) {
            group.position.set(position[0], position[1], position[2]);
        }
        if (rotation) {
            group.quaternion.set(rotation[0], rotation[1], rotation[2], rotation[3]);
        }

        this.scene.add(group);

        this.avatars.set(sessionId, {
            group,
            nameplate,
            targetPos: new THREE.Vector3(
                position ? position[0] : 0,
                position ? position[1] : 1.6,
                position ? position[2] : 0
            ),
            targetRot: new THREE.Quaternion(
                rotation ? rotation[0] : 0,
                rotation ? rotation[1] : 0,
                rotation ? rotation[2] : 0,
                rotation ? rotation[3] : 1
            ),
            displayName,
            color,
            animation: 'idle',
        });
    }

    _destroyAvatar(sessionId) {
        const data = this.avatars.get(sessionId);
        if (!data) return;
        this.scene.remove(data.group);
        data.group.traverse(c => {
            if (c.geometry) c.geometry.dispose();
            if (c.material) c.material.dispose();
        });
        this.avatars.delete(sessionId);
    }

    _makeNameplate(name) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath();
        ctx.roundRect(30, 8, 196, 48, 12);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(name, 128, 32);

        const tex = new THREE.CanvasTexture(canvas);
        tex.minFilter = THREE.LinearFilter;
        const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.scale.set(1.0, 0.25, 1);
        return sprite;
    }
}

export { AvatarSystem };
