/**
 * 浮空岛 — 漂浮在云海中的神秘岛屿
 */
import * as THREE from 'three';
import { _applySky, _applyLighting, _makeCloud, _makeParticleRing } from '../world-builder.js';

function build(scene, config, tcfg) {
    _applySky(scene, config);
    _applyLighting(scene, config);

    const center = new THREE.Vector3(0, 6, 0);
    const topRadius = tcfg.island_radius || 4.5;
    const height = tcfg.island_height || 10;
    const bottomRadius = 0.3;
    const grassColor = tcfg.grass_color || '#4a7c3f';

    const group = new THREE.Group();
    scene.add(group);

    // 锥体
    const coneGeom = new THREE.CylinderGeometry(bottomRadius, topRadius, height, 32);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x6b5e4a, roughness: 0.8, metalness: 0.05 });
    const cone = new THREE.Mesh(coneGeom, coneMat);
    cone.position.copy(center);
    cone.position.y -= height / 2;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    // 顶部草皮
    const topGeom = new THREE.CylinderGeometry(topRadius, topRadius, 0.3, 32);
    const topMat = new THREE.MeshStandardMaterial({ color: grassColor, roughness: 0.7 });
    const topDisk = new THREE.Mesh(topGeom, topMat);
    topDisk.position.copy(center);
    topDisk.position.y += 0.15;
    topDisk.castShadow = true;
    topDisk.receiveShadow = true;
    group.add(topDisk);

    // 草地环
    const rimGeom = new THREE.TorusGeometry(topRadius - 0.15, 0.25, 8, 32);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x5a9645, roughness: 0.6 });
    const rim = new THREE.Mesh(rimGeom, rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.copy(center);
    rim.position.y += 0.3;
    rim.castShadow = true;
    group.add(rim);

    // 岩层环
    for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        const rockY = center.y - height * t;
        const rockR = bottomRadius + (topRadius - bottomRadius) * (1 - t);
        const rockGeom = new THREE.TorusGeometry(rockR, 0.15 + Math.random() * 0.2, 8, 32);
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 0.9 });
        const rockRing = new THREE.Mesh(rockGeom, rockMat);
        rockRing.rotation.x = Math.PI / 2;
        rockRing.position.y = rockY;
        rockRing.castShadow = true;
        group.add(rockRing);
    }

    // 底部水晶
    const crystalGeom = new THREE.OctahedronGeometry(0.5, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x7c3aed, roughness: 0.2, metalness: 0.3,
        emissive: 0x2a1050, emissiveIntensity: 0.8,
    });
    const crystal = new THREE.Mesh(crystalGeom, crystalMat);
    crystal.position.copy(center);
    crystal.position.y -= height + 0.3;
    crystal.scale.set(1, 1.8, 1);
    group.add(crystal);

    // 浮空碎石
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const dist = topRadius + 1.5 + Math.random() * 2.5;
        const heightOff = (Math.random() - 0.5) * 3;
        const rockGeom = new THREE.IcosahedronGeometry(0.2 + Math.random() * 0.5, 1);
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.9 });
        const smallRock = new THREE.Mesh(rockGeom, rockMat);
        smallRock.position.set(
            center.x + Math.cos(angle) * dist,
            center.y + heightOff,
            center.z + Math.sin(angle) * dist
        );
        smallRock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        smallRock.castShadow = true;
        group.add(smallRock);
    }

    // 云朵
    for (let i = 0; i < 8; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = topRadius + 2 + Math.random() * 6;
        const cloudY = center.y + 2 + Math.random() * 4;
        group.add(_makeCloud(
            center.x + Math.cos(angle) * dist, cloudY,
            center.z + Math.sin(angle) * dist, 0.8 + Math.random() * 1.5
        ));
    }

    // 粒子
    scene.add(_makeParticleRing(center, topRadius, 200));

    return {
        islandCenter: center,
        surfaceY: center.y + 0.3,
        islandRadius: topRadius,
    };
}

export { build };
