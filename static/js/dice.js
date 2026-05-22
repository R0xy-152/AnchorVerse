/**
 * AnchorVerse — 骰子系统
 * 3D 骰子投掷 + 物理模拟 + 结果判定
 */
import * as THREE from 'three';

const FACE_DIRS = [
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0),
];

const DOT_PATTERNS = [
    [4], [0, 8], [0, 4, 8], [0, 2, 6, 8],
    [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8],
];

class DiceSystem {
    constructor(scene) {
        this.scene = scene;
        this._dice = [];
    }

    /** 在指定位置投掷骰子，返回骰子 mesh 数组 */
    rollAt(position, count = 2) {
        const results = [];
        for (let i = 0; i < count; i++) {
            const geom = new THREE.BoxGeometry(0.15, 0.15, 0.15);
            const mats = Array(6).fill(null).map(() =>
                new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
            );
            this._paintFaces(mats);

            const dice = new THREE.Mesh(geom, mats);
            dice.position.copy(position);
            dice.position.x += (i - 0.5) * 0.3;
            dice.position.y += 1.5 + Math.random() * 0.5;
            dice.castShadow = true;

            dice.userData.vel = new THREE.Vector3(
                (Math.random() - 0.5) * 2,
                3 + Math.random() * 3,
                (Math.random() - 0.5) * 2
            );
            dice.userData.angVel = new THREE.Vector3(
                Math.random() * 15, Math.random() * 15, Math.random() * 15
            );
            dice.userData.result = null;

            this.scene.add(dice);
            this._dice.push(dice);
            results.push(dice);
        }

        // 3 秒后结算
        setTimeout(() => {
            for (const d of results) {
                const up = new THREE.Vector3(0, 1, 0);
                up.applyQuaternion(d.quaternion);
                const face = this._closestFace(up);
                d.userData.result = face;
                this._snapToFace(d, face);
            }
            const vals = results.map(d => d.userData.result + 1);
            const el = document.createElement('div');
            el.className = 'toast';
            el.textContent = `\u{1F3B2} \u{9AB0}\u{5B50}: ${vals.join(' + ')} = ${vals.reduce((a, b) => a + b, 0)}`;
            document.body.appendChild(el);
            setTimeout(() => el.remove(), 4500);
        }, 3000);

        return results;
    }

    /** 每帧物理更新 */
    tick(delta, getSurfaceY) {
        const surfaceY = getSurfaceY() + 0.075;
        for (const dice of this._dice) {
            if (!dice.userData.vel) continue;
            dice.userData.vel.y -= 9.8 * delta;
            dice.position.x += dice.userData.vel.x * delta;
            dice.position.y += dice.userData.vel.y * delta;
            dice.position.z += dice.userData.vel.z * delta;
            dice.rotation.x += dice.userData.angVel.x * delta;
            dice.rotation.y += dice.userData.angVel.y * delta;
            dice.rotation.z += dice.userData.angVel.z * delta;

            if (dice.position.y <= surfaceY) {
                dice.position.y = surfaceY;
                if (dice.userData.vel.y < -0.5) {
                    dice.userData.vel.y *= -0.3;
                    dice.userData.angVel.multiplyScalar(0.5);
                } else {
                    dice.userData.vel.set(0, 0, 0);
                    dice.userData.angVel.multiplyScalar(0.9);
                }
            }
        }
    }

    // ── 内部 ──────────────────────────────────────────────

    _paintFaces(mats) {
        for (let face = 0; face < 6; face++) {
            const canvas = document.createElement('canvas');
            canvas.width = 64; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 64, 64);
            ctx.fillStyle = '#111111';
            for (const pos of DOT_PATTERNS[face]) {
                const col = pos % 3;
                const row = Math.floor(pos / 3);
                ctx.beginPath();
                ctx.arc(16 + col * 16, 16 + row * 16, 5, 0, Math.PI * 2);
                ctx.fill();
            }
            const tex = new THREE.CanvasTexture(canvas);
            tex.needsUpdate = true;
            mats[face].map = tex;
            mats[face].needsUpdate = true;
        }
    }

    _closestFace(normal) {
        let best = 0, bestDot = -Infinity;
        for (let i = 0; i < 6; i++) {
            const d = normal.dot(FACE_DIRS[i]);
            if (d > bestDot) { bestDot = d; best = i; }
        }
        return best;
    }

    _snapToFace(dice, face) {
        const q = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0), FACE_DIRS[face]
        );
        dice.quaternion.copy(q);
    }
}

export { DiceSystem };
