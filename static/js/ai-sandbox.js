/**
 * AnchorVerse — AI 代码沙箱
 * 受限执行 LLM 生成的 Three.js 构造代码，返回 THREE.Group
 */
import * as THREE from 'three';

// 白名单：允许的 Three.js 构造器
const WHITELIST = {
    Group: THREE.Group,
    Mesh: THREE.Mesh,
    Vector3: THREE.Vector3,
    Euler: THREE.Euler,
    Quaternion: THREE.Quaternion,
    Color: THREE.Color,
    // 几何体
    BoxGeometry: THREE.BoxGeometry,
    CylinderGeometry: THREE.CylinderGeometry,
    SphereGeometry: THREE.SphereGeometry,
    ConeGeometry: THREE.ConeGeometry,
    TorusGeometry: THREE.TorusGeometry,
    TorusKnotGeometry: THREE.TorusKnotGeometry,
    RingGeometry: THREE.RingGeometry,
    IcosahedronGeometry: THREE.IcosahedronGeometry,
    OctahedronGeometry: THREE.OctahedronGeometry,
    DodecahedronGeometry: THREE.DodecahedronGeometry,
    TetrahedronGeometry: THREE.TetrahedronGeometry,
    LatheGeometry: THREE.LatheGeometry,
    ExtrudeGeometry: THREE.ExtrudeGeometry,
    TubeGeometry: THREE.TubeGeometry,
    Shape: THREE.Shape,
    Path: THREE.Path,
    CurvePath: THREE.CurvePath,
    CubicBezierCurve3: THREE.CubicBezierCurve3,
    QuadraticBezierCurve3: THREE.QuadraticBezierCurve3,
    CatmullRomCurve3: THREE.CatmullRomCurve3,
    EllipseCurve: THREE.EllipseCurve,
    SplineCurve: THREE.SplineCurve,
    LineCurve3: THREE.LineCurve3,
    // 材质
    MeshStandardMaterial: THREE.MeshStandardMaterial,
    MeshPhongMaterial: THREE.MeshPhongMaterial,
    MeshLambertMaterial: THREE.MeshLambertMaterial,
    MeshBasicMaterial: THREE.MeshBasicMaterial,
    MeshToonMaterial: THREE.MeshToonMaterial,
};

/**
 * 在受限上下文中执行 LLM 生成的代码
 * @param {string} code — LLM 生成的 JS 代码
 * @returns {THREE.Group}
 */
function executeAICode(code) {
    // 移除可能残留的 markdown 包装
    code = code.replace(/^```\w*\n?/gm, '').replace(/```$/gm, '').trim();

    // 提取导出变量名（代码最后一行的标识符）
    const lines = code.split('\n').filter(l => l.trim());
    const lastLine = lines[lines.length - 1].trim().replace(/;$/, '');

    // 确保代码返回 group
    if (!code.includes('return')) {
        if (lastLine && /^[a-zA-Z_$][\w$]*$/.test(lastLine)) {
            code = code.replace(new RegExp(`${lastLine};?\\s*$`), `return ${lastLine};`);
        } else {
            code += '\nreturn group;';
        }
    }

    // 构建沙箱参数
    const sandboxKeys = ['THREE', 'Math', 'Number', 'parseFloat', 'parseInt'];
    const sandboxValues = [WHITELIST, Math, Number, parseFloat, parseInt];

    // 使用 new Function 创建受限执行环境
    const fn = new Function(...sandboxKeys, `"use strict";\n${code}`);

    try {
        const result = fn(...sandboxValues);
        if (result instanceof THREE.Group) {
            // 设置默认阴影
            result.traverse(c => {
                if (c.isMesh) {
                    c.castShadow = c.castShadow !== false;
                    c.receiveShadow = c.receiveShadow !== false;
                }
            });
            return result;
        }
        throw new Error('AI 代码未返回 THREE.Group');
    } catch (e) {
        console.error('AI 代码执行失败:', e.message);
        throw e;
    }
}

export { executeAICode };
