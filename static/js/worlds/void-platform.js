/**
 * 虚空平台 — 极简黑色平台悬浮于霓虹虚空
 */
import * as THREE from 'three';
import { _applySky, _applyLighting } from '../world-builder.js';

function build(scene, config, tcfg) {
    _applySky(scene, config);
    _applyLighting(scene, config);

    const platformSize = tcfg.platform_size || 8;
    const neonColor = tcfg.neon_color || '#7c3aed';
    const center = new THREE.Vector3(0, 0, 0);

    // 主平台
    const platGeom = new THREE.BoxGeometry(platformSize, 0.2, platformSize);
    const platMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.3, metalness: 0.8 });
    const platform = new THREE.Mesh(platGeom, platMat);
    platform.position.y = -0.1;
    platform.receiveShadow = true;
    scene.add(platform);

    // 网格线
    if (tcfg.grid_lines !== false) {
        const gridSize = platformSize / 2 - 0.5;
        const mat = new THREE.LineBasicMaterial({ color: neonColor, transparent: true, opacity: 0.3 });
        for (let i = -gridSize; i <= gridSize; i += 1) {
            const ptsX = [new THREE.Vector3(i, 0.01, -gridSize), new THREE.Vector3(i, 0.01, gridSize)];
            scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsX), mat));
            const ptsZ = [new THREE.Vector3(-gridSize, 0.01, i), new THREE.Vector3(gridSize, 0.01, i)];
            scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsZ), mat));
        }
    }

    // 边缘霓虹光带
    const edgeGeom = new THREE.TorusGeometry(platformSize / 2 - 0.1, 0.05, 8, 4);
    const edgeMat = new THREE.MeshBasicMaterial({ color: neonColor });
    const edge = new THREE.Mesh(edgeGeom, edgeMat);
    edge.rotation.x = Math.PI / 2;
    edge.position.y = 0.01;
    scene.add(edge);

    // 下方粒子
    const particlesGeom = new THREE.BufferGeometry();
    const pCount = 300;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
        pPos[i * 3] = (Math.random() - 0.5) * 30;
        pPos[i * 3 + 1] = -Math.random() * 20;
        pPos[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    particlesGeom.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
        color: neonColor, size: 0.06, transparent: true,
        opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(particlesGeom, pMat));

    return {
        islandCenter: center,
        surfaceY: 0.01,
        islandRadius: platformSize / 2 - 0.5,
    };
}

export { build };
