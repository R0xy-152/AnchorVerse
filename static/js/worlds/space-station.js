/**
 * 太空站 — 环绕地球轨道，星空无垠
 */
import * as THREE from 'three';
import { _applySky, _applyLighting } from '../world-builder.js';

function build(scene, config, tcfg) {
    _applySky(scene, config);
    _applyLighting(scene, config);

    const platformRadius = tcfg.platform_radius || 6;
    const ringSegments = tcfg.ring_segments || 4;
    const center = new THREE.Vector3(0, 4, 0);

    // 主平台
    const platGeom = new THREE.CylinderGeometry(platformRadius, platformRadius, 0.3, 48);
    const platMat = new THREE.MeshStandardMaterial({ color: 0x889999, roughness: 0.3, metalness: 0.8 });
    const platform = new THREE.Mesh(platGeom, platMat);
    platform.position.copy(center);
    platform.receiveShadow = true;
    scene.add(platform);

    // 环形结构
    for (let i = 0; i < ringSegments; i++) {
        const angle = (i / ringSegments) * Math.PI * 2;
        const ringGeom = new THREE.TorusGeometry(platformRadius + 1.5, 0.2, 8, 48);
        const ringMat = new THREE.MeshStandardMaterial({
            color: 0x7c3aed, roughness: 0.2, metalness: 0.9,
            emissive: 0x1a0850, emissiveIntensity: 0.5,
        });
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.position.copy(center);
        ring.rotation.x = Math.PI / 2;
        scene.add(ring);
    }

    // 中央核心柱
    const coreGeom = new THREE.CylinderGeometry(0.5, 0.6, 3, 16);
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.2, metalness: 0.9 });
    const core = new THREE.Mesh(coreGeom, coreMat);
    core.position.set(center.x, center.y + 1.5, center.z);
    core.castShadow = true;
    scene.add(core);

    // 核心光环
    const glowGeom = new THREE.TorusGeometry(0.7, 0.08, 8, 24);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x44ccff });
    const glow = new THREE.Mesh(glowGeom, glowMat);
    glow.position.set(center.x, center.y + 2.5, center.z);
    scene.add(glow);

    // 星星背景
    const starsGeom = new THREE.BufferGeometry();
    const starsCount = 500;
    const starsPositions = new Float32Array(starsCount * 3);
    for (let i = 0; i < starsCount; i++) {
        starsPositions[i * 3] = (Math.random() - 0.5) * 80;
        starsPositions[i * 3 + 1] = (Math.random() - 0.5) * 80;
        starsPositions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    starsGeom.setAttribute('position', new THREE.BufferAttribute(starsPositions, 3));
    const starsMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.1, transparent: true, opacity: 0.8 });
    const stars = new THREE.Points(starsGeom, starsMat);
    scene.add(stars);

    return {
        islandCenter: center,
        surfaceY: center.y + 0.15,
        islandRadius: platformRadius,
    };
}

export { build };
