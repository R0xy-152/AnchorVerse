/**
 * 沙漠绿洲 — 金色沙丘中的一汪清泉，棕榈成荫
 */
import * as THREE from 'three';
import { _applySky, _applyLighting, _makePalmTree } from '../world-builder.js';

function build(scene, config, tcfg) {
    _applySky(scene, config);
    _applyLighting(scene, config);

    const oasisRadius = tcfg.oasis_radius || 4;
    const duneCount = tcfg.dune_count || 6;
    const palmCount = tcfg.palm_count || 5;
    const center = new THREE.Vector3(0, 0, 0);

    // 沙地
    const sandGeom = new THREE.PlaneGeometry(50, 50, 40, 40);
    const posAttr = sandGeom.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const dist = Math.sqrt(x * x + y * y);
        if (dist > oasisRadius) {
            posAttr.setZ(i, Math.sin(x * 0.3) * Math.cos(y * 0.5) * 2
                + Math.cos(x * 0.2 + y * 0.3) * 3);
        }
    }
    sandGeom.computeVertexNormals();
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xddbb77, roughness: 0.9 });
    const sand = new THREE.Mesh(sandGeom, sandMat);
    sand.rotation.x = -Math.PI / 2;
    sand.receiveShadow = true;
    scene.add(sand);

    // 水面
    const waterGeom = new THREE.CircleGeometry(oasisRadius, 32);
    const waterMat = new THREE.MeshStandardMaterial({
        color: 0x4499cc, roughness: 0.1, metalness: 0.5,
        transparent: true, opacity: 0.85,
    });
    const water = new THREE.Mesh(waterGeom, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.03;
    scene.add(water);

    // 棕榈树
    for (let i = 0; i < palmCount; i++) {
        const angle = (i / palmCount) * Math.PI * 2 + Math.random() * 0.3;
        const dist = oasisRadius * 0.6 + Math.random() * oasisRadius * 0.3;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        scene.add(_makePalmTree(x, 0, z));
    }

    // 沙丘
    for (let i = 0; i < duneCount; i++) {
        const angle = (i / duneCount) * Math.PI * 2;
        const dist = oasisRadius + 3 + Math.random() * 8;
        const duneGeom = new THREE.SphereGeometry(2 + Math.random() * 3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3);
        const dune = new THREE.Mesh(duneGeom, sandMat);
        dune.position.set(Math.cos(angle) * dist, -0.5, Math.sin(angle) * dist);
        dune.scale.y = 0.3;
        dune.castShadow = true;
        dune.receiveShadow = true;
        scene.add(dune);
    }

    return {
        islandCenter: center,
        surfaceY: 0.05,
        islandRadius: oasisRadius,
    };
}

export { build };
