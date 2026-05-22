/**
 * AnchorVerse — World Builder
 * 调度器: 根据 world_config 分发到各世界模板
 * 共享几何体: 云/粒子/树/花/棕榈树
 */
import * as THREE from 'three';
import { build as buildFloatingIsland } from './worlds/floating-island.js';
import { build as buildCastleHall } from './worlds/castle-hall.js';
import { build as buildSpaceStation } from './worlds/space-station.js';
import { build as buildForestClearing } from './worlds/forest-clearing.js';
import { build as buildDesertOasis } from './worlds/desert-oasis.js';
import { build as buildVoidPlatform } from './worlds/void-platform.js';

/**
 * @param {THREE.Scene} scene
 * @param {object} config — 来自 room_state.world_config
 * @returns {{ islandCenter: THREE.Vector3, surfaceY: number, islandRadius: number }}
 */
function buildWorld(scene, config) {
    const terrainType = config.terrain_type || 'floating_island';
    const tcfg = config.terrain_config || {};

    switch (terrainType) {
        case 'castle_hall':       return buildCastleHall(scene, config, tcfg);
        case 'space_station':     return buildSpaceStation(scene, config, tcfg);
        case 'forest_clearing':   return buildForestClearing(scene, config, tcfg);
        case 'desert_oasis':      return buildDesertOasis(scene, config, tcfg);
        case 'void_platform':     return buildVoidPlatform(scene, config, tcfg);
        case 'floating_island':
        default:                  return buildFloatingIsland(scene, config, tcfg);
    }
}

// ── 场景光照 ──────────────────────────────────────────────

function _applyLighting(scene, config) {
    const ambColor = config.ambient_light || '#8899bb';
    const ambInt = config.ambient_intensity || 2.0;
    const sunColor = config.sun_color || '#ffeedd';
    const sunInt = config.sun_intensity || 4.0;

    scene.add(new THREE.AmbientLight(ambColor, ambInt));
    const sun = new THREE.DirectionalLight(sunColor, sunInt);
    sun.position.set(20, 25, 10);
    sun.castShadow = true;
    scene.add(sun);

    const sky = new THREE.DirectionalLight(config.ambient_light || '#aaccff', ambInt * 0.7);
    sky.position.set(-10, 15, -5);
    scene.add(sky);
}

function _applySky(scene, config) {
    scene.background = new THREE.Color(config.sky_color || '#87ceeb');
    scene.fog = new THREE.Fog(
        config.fog_color || '#c8dce8',
        config.fog_near || 30,
        config.fog_far || 80
    );
}

// ── 共享几何体 ────────────────────────────────────────────

function _makeCloud(x, y, z, scale) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.6 });
    for (let j = 0; j < 5; j++) {
        const blobGeom = new THREE.SphereGeometry((0.4 + Math.random() * 0.6) * scale, 8, 6);
        const blob = new THREE.Mesh(blobGeom, mat);
        blob.position.set(Math.random() * 1.5 * scale, Math.random() * 0.4 * scale, Math.random() * 1.5 * scale);
        group.add(blob);
    }
    group.position.set(x, y, z);
    return group;
}

function _makeParticleRing(center, topRadius, count) {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = topRadius + 3 + Math.random() * 15;
        positions[i * 3] = center.x + Math.cos(angle) * dist;
        positions[i * 3 + 1] = center.y + (Math.random() - 0.3) * 20;
        positions[i * 3 + 2] = center.z + Math.sin(angle) * dist;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
        color: 0xaaaacc, size: 0.08, transparent: true,
        opacity: 0.5, depthWrite: false,
    });
    return new THREE.Points(geom, mat);
}

function _makeTree(x, y, z, height) {
    const group = new THREE.Group();
    const trunkGeom = new THREE.CylinderGeometry(0.15, 0.22, height * 0.6, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.9 });
    const trunk = new THREE.Mesh(trunkGeom, trunkMat);
    trunk.position.y = height * 0.3;
    trunk.castShadow = true;
    group.add(trunk);

    const foliageColor = 0x3a6b2a;
    for (let j = 0; j < 3; j++) {
        const crownGeom = new THREE.ConeGeometry(0.6 + j * 0.3, height * 0.5, 8);
        const crownMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.8 });
        const crown = new THREE.Mesh(crownGeom, crownMat);
        crown.position.y = height * 0.5 + j * 0.5;
        crown.castShadow = true;
        crown.receiveShadow = true;
        group.add(crown);
    }

    group.position.set(x, y, z);
    return group;
}

function _makeFlower(color) {
    const group = new THREE.Group();
    const stemGeom = new THREE.CylinderGeometry(0.015, 0.02, 0.3, 6);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3a6b2a });
    const stem = new THREE.Mesh(stemGeom, stemMat);
    stem.position.y = 0.15;
    group.add(stem);

    const petalGeom = new THREE.SphereGeometry(0.06, 6, 4);
    const petalMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
    const petal = new THREE.Mesh(petalGeom, petalMat);
    petal.position.y = 0.32;
    group.add(petal);

    return group;
}

function _makePalmTree(x, y, z) {
    const group = new THREE.Group();
    const trunkGeom = new THREE.CylinderGeometry(0.12, 0.18, 3, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0xaa8855, roughness: 0.8 });
    const trunk = new THREE.Mesh(trunkGeom, trunkMat);
    trunk.position.y = 1.5;
    trunk.rotation.z = (Math.random() - 0.5) * 0.3;
    trunk.rotation.x = (Math.random() - 0.5) * 0.3;
    trunk.castShadow = true;
    group.add(trunk);

    for (let j = 0; j < 7; j++) {
        const angle = (j / 7) * Math.PI * 2;
        const leafGeom = new THREE.BoxGeometry(0.08, 0.02, 1.5);
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x5a9645, roughness: 0.7, side: THREE.DoubleSide });
        const leaf = new THREE.Mesh(leafGeom, leafMat);
        leaf.position.y = 3;
        leaf.rotation.y = angle;
        leaf.rotation.z = 0.6 + Math.random() * 0.4;
        leaf.castShadow = true;
        group.add(leaf);
    }

    group.position.set(x, y, z);
    return group;
}

export { buildWorld, _applySky, _applyLighting, _makeCloud, _makeParticleRing, _makeTree, _makeFlower, _makePalmTree };
