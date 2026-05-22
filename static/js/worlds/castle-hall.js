/**
 * 城堡大厅 — 哥特式石柱大厅，烛光摇曳
 */
import * as THREE from 'three';
import { _applySky, _applyLighting } from '../world-builder.js';

function build(scene, config, tcfg) {
    _applySky(scene, config);
    _applyLighting(scene, config);

    const floorSize = tcfg.floor_size || 12;
    const pillarCount = tcfg.pillar_count || 8;
    const wallColor = tcfg.wall_color || '#4a4a5a';
    const center = new THREE.Vector3(0, 0, 0);

    // 地板
    const floorGeom = new THREE.PlaneGeometry(floorSize, floorSize);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x3a3a44, roughness: 0.5 });
    const floor = new THREE.Mesh(floorGeom, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // 棋盘格地板装饰
    const tileSize = floorSize / 8;
    for (let x = -4; x < 4; x++) {
        for (let z = -4; z < 4; z++) {
            if ((x + z) % 2 !== 0) continue;
            const tileGeom = new THREE.PlaneGeometry(tileSize * 0.9, tileSize * 0.9);
            const tileMat = new THREE.MeshStandardMaterial({ color: 0x4a4a50, roughness: 0.6 });
            const tile = new THREE.Mesh(tileGeom, tileMat);
            tile.rotation.x = -Math.PI / 2;
            tile.position.set(x * tileSize, 0.005, z * tileSize);
            tile.receiveShadow = true;
            scene.add(tile);
        }
    }

    // 石柱
    for (let i = 0; i < pillarCount; i++) {
        const angle = (i / pillarCount) * Math.PI * 2;
        const dist = floorSize / 2 - 1.2;
        const px = Math.cos(angle) * dist;
        const pz = Math.sin(angle) * dist;

        const pillarGeom = new THREE.CylinderGeometry(0.25, 0.3, 5, 16);
        const pillarMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.8 });
        const pillar = new THREE.Mesh(pillarGeom, pillarMat);
        pillar.position.set(px, 2.5, pz);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        scene.add(pillar);

        const capitalGeom = new THREE.CylinderGeometry(0.35, 0.25, 0.4, 16);
        const capital = new THREE.Mesh(capitalGeom, pillarMat);
        capital.position.set(px, 5.1, pz);
        scene.add(capital);
    }

    // 蜡烛光源
    for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const dist = floorSize / 2 - 2;
        const candleLight = new THREE.PointLight(0xffaa55, 8, 8);
        candleLight.position.set(Math.cos(angle) * dist, 2, Math.sin(angle) * dist);
        scene.add(candleLight);
    }

    return {
        islandCenter: center,
        surfaceY: 0.05,
        islandRadius: floorSize / 2 - 1,
    };
}

export { build };
