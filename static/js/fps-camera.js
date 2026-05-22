/**
 * AnchorVerse — FPS 相机控制器
 * WASD 移动 + 鼠标视角 + 跳跃 + 碰撞检测 + 虚空传送
 */
import * as THREE from 'three';

const PI_2 = Math.PI / 2;

class FPSCamera {
    constructor(camera, showToast, onTeleport) {
        this.camera = camera;
        this._showToast = showToast || (() => {});
        this._onTeleport = onTeleport || (() => {});

        this.keys = {};
        this.yaw = 0;
        this.pitch = 0;
        this.velocity = new THREE.Vector3();
        this._verticalVelocity = 0;
        this._isPointerLocked = false;

        this._initEvents();
    }

    get isPointerLocked() { return this._isPointerLocked; }

    /** 每帧更新: delta 秒 */
    update(delta, islandCenter, islandRadius, getSurfaceY) {
        const speed = this.keys['ShiftLeft'] ? 8 : 4;
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        forward.y = 0; forward.normalize();
        const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

        this.velocity.set(0, 0, 0);
        if (this.keys['KeyW']) this.velocity.add(forward);
        if (this.keys['KeyS']) this.velocity.sub(forward);
        if (this.keys['KeyA']) this.velocity.sub(right);
        if (this.keys['KeyD']) this.velocity.add(right);

        this.velocity.normalize().multiplyScalar(speed * delta);
        this.camera.position.add(this.velocity);

        const surfaceY = getSurfaceY() + 1.6;
        const dx = this.camera.position.x - islandCenter.x;
        const dz = this.camera.position.z - islandCenter.z;
        const onIsland = Math.sqrt(dx * dx + dz * dz) <= islandRadius;

        // 跳跃
        if (this.keys['Space'] && onIsland && Math.abs(this._verticalVelocity) < 0.01) {
            this._verticalVelocity = 5;
        }
        this._verticalVelocity -= 15 * delta;
        this.camera.position.y += this._verticalVelocity * delta;

        if (onIsland && this.camera.position.y <= surfaceY) {
            this.camera.position.y = surfaceY;
            this._verticalVelocity = 0;
        }

        // 掉下虚空 → 传送回岛面
        if (this.camera.position.y < islandCenter.y - 20) {
            const teleportPos = new THREE.Vector3(islandCenter.x, surfaceY, islandCenter.z);
            this._onTeleport(teleportPos);
            this.camera.position.copy(teleportPos);
            this._verticalVelocity = 0;
            this._showToast('你掉入了虚空！已传送回');
        }

        // 旋转
        const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
        this.camera.quaternion.setFromEuler(euler);
    }

    // ── 事件 ──────────────────────────────────────────────

    _initEvents() {
        document.addEventListener('mousemove', (e) => {
            if (!this._isPointerLocked) return;
            this.yaw -= e.movementX * 0.002;
            this.pitch -= e.movementY * 0.002;
            this.pitch = Math.max(-PI_2, Math.min(PI_2, this.pitch));
        });

        document.addEventListener('pointerlockchange', () => {
            this._isPointerLocked = document.pointerLockElement === this.camera._rendererDom;
        });

        // 点击锁定指针
        this.camera._rendererDom.addEventListener('click', () => {
            if (!this._isPointerLocked) this.camera._rendererDom.requestPointerLock();
        });
    }

    /** 设置 renderer.domElement 引用（在 initEvents 后调用） */
    setRendererDom(domElement) {
        this.camera._rendererDom = domElement;
    }
}

export { FPSCamera };
