/**
 * 森林空地 — 巨树环绕的林间空地，阳光透过叶隙
 */
import * as THREE from 'three';
import { _applySky, _applyLighting, _makeTree, _makeFlower } from '../world-builder.js';

function build(scene, config, tcfg) {
    _applySky(scene, config);
    _applyLighting(scene, config);

    const clearingRadius = tcfg.clearing_radius || 5;
    const treeCount = tcfg.tree_count || 20;
    const treeRange = tcfg.tree_height_range || [3, 8];
    const center = new THREE.Vector3(0, 0, 0);

    // 地面 — 大片草地
    const groundGeom = new THREE.PlaneGeometry(40, 40, 32, 32);
    const posAttr = groundGeom.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const dist = Math.sqrt(x * x + y * y);
        if (dist > clearingRadius) {
            posAttr.setZ(i, Math.sin(x * 0.7) * Math.cos(y * 0.7) * 0.8
                + Math.sin(x * 1.3 + y * 0.9) * 0.3);
        }
    }
    groundGeom.computeVertexNormals();
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x4a7c3f, roughness: 0.8 });
    const ground = new THREE.Mesh(groundGeom, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);

    // 空地 — 浅色表面
    const clearingGeom = new THREE.CylinderGeometry(clearingRadius, clearingRadius, 0.05, 32);
    const clearingMat = new THREE.MeshStandardMaterial({ color: 0x8a9a5a, roughness: 0.9 });
    const clearing = new THREE.Mesh(clearingGeom, clearingMat);
    clearing.position.y = 0.02;
    clearing.receiveShadow = true;
    scene.add(clearing);

    // 树木
    for (let i = 0; i < treeCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = clearingRadius + 1.5 + Math.random() * 10;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const h = treeRange[0] + Math.random() * (treeRange[1] - treeRange[0]);
        scene.add(_makeTree(x, 0, z, h));
    }

    // 随机野花
    for (let i = 0; i < 30; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * (clearingRadius - 0.5);
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const flower = _makeFlower(
            ['#ff3366', '#ffcc00', '#ff8800', '#ff66aa', '#ffffff'][Math.floor(Math.random() * 5)]
        );
        flower.position.set(x, 0.04, z);
        scene.add(flower);
    }

    // 阳光束
    for (let i = 0; i < 3; i++) {
        const beamGeom = new THREE.CylinderGeometry(0.1, 0.6, 15, 8, 1, true);
        const beamMat = new THREE.MeshBasicMaterial({
            color: 0xffeedd, transparent: true, opacity: 0.06,
            side: THREE.DoubleSide, depthWrite: false,
        });
        const beam = new THREE.Mesh(beamGeom, beamMat);
        beam.position.set((Math.random() - 0.5) * 6, 7, (Math.random() - 0.5) * 6);
        beam.rotation.x = Math.PI * 0.15;
        scene.add(beam);
    }

    return {
        islandCenter: center,
        surfaceY: 0.05,
        islandRadius: clearingRadius,
    };
}

export { build };
