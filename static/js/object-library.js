/**
 * AnchorVerse — 预置物件库
 * 纯数据 + THREE.js 几何生成器，无状态
 */
import * as THREE from 'three';

// ── 物件生成器 ────────────────────────────────────────────

function _table() {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.8));
    g.add(top);
    for (let x = -1; x <= 1; x += 2) {
        for (let z = -1; z <= 1; z += 2) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8));
            leg.position.set(x * 0.3, -0.32, z * 0.3);
            g.add(leg);
        }
    }
    return g;
}

function _chair() {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.04, 0.35));
    seat.position.y = 0.3;
    g.add(seat);
    for (let x = -1; x <= 1; x += 2) {
        for (let z = -1; z <= 1; z += 2) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 6));
            leg.position.set(x * 0.14, 0.14, z * 0.14);
            g.add(leg);
        }
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 0.03));
    back.position.set(0, 0.5, -0.16);
    g.add(back);
    return g;
}

function _shelf() {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.25));
        shelf.position.y = i * 0.3;
        g.add(shelf);
    }
    return g;
}

function _wineGlass() {
    const g = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8));
    bowl.position.y = 0.14;
    bowl.scale.set(1, 0.7, 1);
    g.add(bowl);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 6));
    stem.position.y = 0.07;
    g.add(stem);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.02, 12));
    base.position.y = 0.01;
    g.add(base);
    return g;
}

function _bottle() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 16));
    body.position.y = 0.1;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.08, 12));
    neck.position.y = 0.24;
    g.add(neck);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.015, 12));
    lip.position.y = 0.29;
    g.add(lip);
    return g;
}

function _tree() {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.6, 8));
    trunk.position.y = 0.3;
    g.add(trunk);
    for (let i = 0; i < 3; i++) {
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.2 - i * 0.04, 0.3, 8));
        foliage.position.y = 0.55 + i * 0.18;
        g.add(foliage);
    }
    return g;
}

function _flower() {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6));
    stem.position.y = 0.1;
    g.add(stem);
    const petals = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 3));
    petals.position.y = 0.22;
    g.add(petals);
    return g;
}

function _chessPawn() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 12));
    base.position.y = 0.015;
    g.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.08, 12));
    body.position.y = 0.07;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6));
    head.position.y = 0.12;
    g.add(head);
    return g;
}

function _chessBoard() {
    const g = new THREE.Group();
    const tileSize = 0.2;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const isWhite = (row + col) % 2 === 0;
            const tile = new THREE.Mesh(
                new THREE.BoxGeometry(tileSize, 0.02, tileSize),
                new THREE.MeshStandardMaterial({ color: isWhite ? 0xf0d9b5 : 0xb58863, roughness: 0.6 })
            );
            tile.position.set((col - 3.5) * tileSize, 0, (row - 3.5) * tileSize);
            g.add(tile);
        }
    }
    const borderW = 8 * tileSize + 0.12;
    const border = new THREE.Mesh(
        new THREE.BoxGeometry(borderW, 0.04, borderW),
        new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.5 })
    );
    border.position.y = -0.03;
    g.add(border);
    return g;
}

function _rook() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 12));
    base.position.y = 0.02; g.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 12));
    body.position.y = 0.09; g.add(body);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12));
    top.position.y = 0.16; g.add(top);
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.02));
        b.position.set(Math.cos(a) * 0.05, 0.19, Math.sin(a) * 0.05);
        g.add(b);
    }
    return g;
}

function _knight() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.04, 12));
    base.position.y = 0.02; g.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 12));
    body.position.y = 0.08; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04));
    head.position.set(0.03, 0.13, 0);
    head.rotation.z = 0.3;
    g.add(head);
    return g;
}

function _bishop() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.04, 12));
    base.position.y = 0.02; g.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.1, 12));
    body.position.y = 0.09; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 4));
    head.position.y = 0.16; g.add(head);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 3));
    tip.position.y = 0.2; g.add(tip);
    return g;
}

function _queen() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.05, 12));
    base.position.y = 0.025; g.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12));
    body.position.y = 0.11; g.add(body);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.04, 12));
    crown.position.y = 0.19; g.add(crown);
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.012, 4, 3));
        p.position.set(Math.cos(a) * 0.045, 0.22, Math.sin(a) * 0.045);
        g.add(p);
    }
    return g;
}

function _king() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.05, 12));
    base.position.y = 0.025; g.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.14, 12));
    body.position.y = 0.12; g.add(body);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.04, 12));
    head.position.y = 0.21; g.add(head);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.01));
    crossH.position.y = 0.24; g.add(crossH);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.04, 0.01));
    crossV.position.y = 0.25; g.add(crossV);
    return g;
}

function _ceilingLamp() {
    const g = new THREE.Group();
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.25, 12, 1, true));
    shade.position.y = -0.05;
    shade.rotation.x = Math.PI;
    g.add(shade);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 4));
    cord.position.y = 0.15;
    g.add(cord);
    return g;
}

function _floorLamp() {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 8));
    pole.position.y = 0.6;
    g.add(pole);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 12, 1, true));
    shade.position.y = 1.3;
    shade.rotation.x = Math.PI;
    g.add(shade);
    return g;
}

// ── 预置物件库 ────────────────────────────────────────────

const OBJECT_LIBRARY = [
    // 基础形状
    { key: 'cube_default', name: '方块', geom: () => new THREE.BoxGeometry(0.5, 0.5, 0.5), color: '#aaaaaa', cat: '基础' },
    { key: 'sphere_default', name: '球体', geom: () => new THREE.SphereGeometry(0.25, 16, 16), color: '#cccccc', cat: '基础' },
    { key: 'cylinder_default', name: '圆柱', geom: () => new THREE.CylinderGeometry(0.2, 0.2, 0.5, 16), color: '#bbbbbb', cat: '基础' },
    { key: 'cone_default', name: '圆锥', geom: () => new THREE.ConeGeometry(0.2, 0.5, 16), color: '#999999', cat: '基础' },

    // 家具
    { key: 'table_square', name: '方桌', geom: () => _table(), color: '#8b6914', cat: '家具' },
    { key: 'chair_wood', name: '椅子', geom: () => _chair(), color: '#8b6914', cat: '家具' },
    { key: 'bar_counter', name: '吧台', geom: () => new THREE.BoxGeometry(2, 0.6, 0.6), color: '#5c3a1e', cat: '家具' },
    { key: 'sofa', name: '沙发', geom: () => new THREE.BoxGeometry(1.5, 0.6, 0.7), color: '#4a4a6a', cat: '家具' },
    { key: 'shelf', name: '书架', geom: () => _shelf(), color: '#8b6914', cat: '家具' },

    // 容器/餐具
    { key: 'cup_tea', name: '茶杯', geom: () => new THREE.CylinderGeometry(0.08, 0.06, 0.12, 16), color: '#ffffff', cat: '餐具' },
    { key: 'wine_glass', name: '酒杯', geom: () => _wineGlass(), color: '#ddeeff', cat: '餐具' },
    { key: 'bottle', name: '酒瓶', geom: () => _bottle(), color: '#2d5a27', cat: '餐具' },
    { key: 'plate', name: '盘子', geom: () => new THREE.CylinderGeometry(0.18, 0.16, 0.03, 24), color: '#f5f5f5', cat: '餐具' },

    // 自然
    { key: 'tree_pine', name: '松树', geom: () => _tree(), color: '#2d5a27', cat: '自然' },
    { key: 'rock_large', name: '大石头', geom: () => new THREE.IcosahedronGeometry(0.3, 1), color: '#888888', cat: '自然' },
    { key: 'flower_red', name: '红花', geom: () => _flower(), color: '#ff3366', cat: '自然' },
    { key: 'bush', name: '灌木', geom: () => new THREE.SphereGeometry(0.25, 8, 6), color: '#3a6b2a', cat: '自然' },

    // 桌游
    { key: 'chess_board', name: '棋盘', geom: () => _chessBoard(), color: '#f0d9b5', cat: '桌游' },
    { key: 'chess_pawn_white', name: '白兵', geom: () => _chessPawn(), color: '#f0f0e0', cat: '桌游' },
    { key: 'chess_pawn_black', name: '黑兵', geom: () => _chessPawn(), color: '#2a2a2a', cat: '桌游' },
    { key: 'chess_rook_white', name: '白车', geom: () => _rook(), color: '#f0f0e0', cat: '桌游' },
    { key: 'chess_rook_black', name: '黑车', geom: () => _rook(), color: '#2a2a2a', cat: '桌游' },
    { key: 'chess_knight_white', name: '白马', geom: () => _knight(), color: '#f0f0e0', cat: '桌游' },
    { key: 'chess_knight_black', name: '黑马', geom: () => _knight(), color: '#2a2a2a', cat: '桌游' },
    { key: 'chess_bishop_white', name: '白象', geom: () => _bishop(), color: '#f0f0e0', cat: '桌游' },
    { key: 'chess_bishop_black', name: '黑象', geom: () => _bishop(), color: '#2a2a2a', cat: '桌游' },
    { key: 'chess_queen_white', name: '白后', geom: () => _queen(), color: '#f0f0e0', cat: '桌游' },
    { key: 'chess_queen_black', name: '黑后', geom: () => _queen(), color: '#2a2a2a', cat: '桌游' },
    { key: 'chess_king_white', name: '白王', geom: () => _king(), color: '#f0f0e0', cat: '桌游' },
    { key: 'chess_king_black', name: '黑王', geom: () => _king(), color: '#2a2a2a', cat: '桌游' },
    { key: 'dice', name: '骰子', geom: () => new THREE.BoxGeometry(0.15, 0.15, 0.15), color: '#ffffff', cat: '桌游' },
    { key: 'card', name: '卡牌', geom: () => new THREE.BoxGeometry(0.2, 0.005, 0.28), color: '#ffffff', cat: '桌游' },
    { key: 'poker_chip_red', name: '筹码', geom: () => new THREE.CylinderGeometry(0.1, 0.1, 0.03, 24), color: '#cc2222', cat: '桌游' },

    // 照明
    { key: 'lamp_ceiling', name: '吊灯', geom: () => _ceilingLamp(), color: '#ffdd88', cat: '照明' },
    { key: 'candle', name: '蜡烛', geom: () => new THREE.CylinderGeometry(0.03, 0.04, 0.15, 12), color: '#ffeedd', cat: '照明' },
    { key: 'floor_lamp', name: '落地灯', geom: () => _floorLamp(), color: '#dddddd', cat: '照明' },
];

export { OBJECT_LIBRARY, _table, _chair, _shelf, _wineGlass, _bottle, _tree, _flower, _chessPawn, _chessBoard, _rook, _knight, _bishop, _queen, _king, _ceilingLamp, _floorLamp };
