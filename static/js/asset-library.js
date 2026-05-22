/**
 * AnchorVerse — 资产库
 * localStorage 持久化 AI 生成的物件，支持浏览、放置、删除
 */
class AssetLibrary {
    constructor() {
        this._panel = null;
        this._visible = false;
        this._onPlace = null;  // (asset) => void
        this._storageKey = 'cineanchor_assets';
    }

    /** 挂载 UI */
    mount(onPlace) {
        this._onPlace = onPlace || null;

        const el = document.createElement('div');
        el.id = 'asset-library-panel';
        el.innerHTML = `
            <style>
                #asset-library-panel {
                    position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
                    width: 420px; max-height: 500px; overflow-y: auto;
                    background: rgba(0,0,0,0.9); border-radius: 12px; padding: 16px;
                    z-index: 151; display: none;
                    border: 1px solid rgba(255,255,255,0.1);
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                }
                #asset-library-title {
                    color: #ccc; font-size: 15px; font-weight: 600; margin-bottom: 12px;
                    display: flex; justify-content: space-between; align-items: center;
                }
                #asset-library-close {
                    background: none; border: 1px solid rgba(255,255,255,0.2);
                    color: #999; padding: 4px 12px; border-radius: 4px;
                    cursor: pointer; font-size: 12px;
                }
                #asset-library-close:hover { color: #fff; border-color: #f87171; }
                #asset-grid {
                    display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;
                }
                .asset-card {
                    background: rgba(255,255,255,0.05); border-radius: 8px;
                    padding: 10px 6px; cursor: pointer; text-align: center;
                    border: 1px solid rgba(255,255,255,0.06);
                    transition: all 0.15s; position: relative;
                }
                .asset-card:hover { background: rgba(124,58,237,0.2); border-color: #7c3aed; }
                .asset-swatch {
                    width: 32px; height: 32px; border-radius: 6px;
                    margin: 0 auto 6px; border: 1px solid rgba(255,255,255,0.1);
                }
                .asset-name {
                    color: #ccc; font-size: 11px; line-height: 1.3;
                    overflow: hidden; text-overflow: ellipsis;
                    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
                }
                .asset-del {
                    position: absolute; top: 2px; right: 4px;
                    background: none; border: none; color: #666;
                    font-size: 14px; cursor: pointer; padding: 0 3px;
                    opacity: 0; transition: opacity 0.15s;
                }
                .asset-card:hover .asset-del { opacity: 1; }
                .asset-del:hover { color: #f87171; }
                #asset-empty {
                    grid-column: 1 / -1; color: #666; font-size: 13px;
                    text-align: center; padding: 40px 0;
                }
                #asset-hint {
                    color: #555; font-size: 11px; margin-top: 10px; text-align: center;
                }
            </style>
            <div id="asset-library-title">
                <span>资产库 (${this.getAll().length})</span>
                <button id="asset-library-close">关闭</button>
            </div>
            <div id="asset-grid"></div>
            <div id="asset-hint">I 键开关 | /gen 生成的物件自动保存</div>
        `;
        document.body.appendChild(el);
        this._panel = el;

        el.querySelector('#asset-library-close').addEventListener('click', () => this.hide());
    }

    /** 显示/隐藏 */
    show() {
        if (!this._panel) this.mount(this._onPlace);
        this._visible = true;
        this._panel.style.display = 'block';
        this._render();
    }

    hide() {
        this._visible = false;
        if (this._panel) this._panel.style.display = 'none';
    }

    toggle() {
        if (this._visible) this.hide();
        else this.show();
    }

    get visible() { return this._visible; }

    /** 保存资产 */
    save(name, code, prompt, color) {
        const assets = this.getAll();
        // 去重：相同 code 不重复保存
        if (assets.some(a => a.code === code)) return null;

        const asset = {
            id: 'ast_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
            name: name || prompt || '未命名',
            code,
            prompt: prompt || '',
            color: color || '#8b6914',
            createdAt: Date.now(),
        };
        assets.push(asset);
        // 最多保留 100 个
        if (assets.length > 100) assets.splice(0, assets.length - 100);
        localStorage.setItem(this._storageKey, JSON.stringify(assets));
        return asset;
    }

    /** 删除资产 */
    remove(id) {
        const assets = this.getAll().filter(a => a.id !== id);
        localStorage.setItem(this._storageKey, JSON.stringify(assets));
        if (this._visible) this._render();
    }

    /** 获取全部 */
    getAll() {
        try {
            return JSON.parse(localStorage.getItem(this._storageKey) || '[]');
        } catch { return []; }
    }

    // ── 内部 ──────────────────────────────────────────────

    _render() {
        if (!this._panel) return;
        const assets = this.getAll();
        const title = this._panel.querySelector('#asset-library-title span');
        if (title) title.textContent = `资产库 (${assets.length})`;

        const grid = this._panel.querySelector('#asset-grid');
        grid.innerHTML = '';

        if (assets.length === 0) {
            grid.innerHTML = '<div id="asset-empty">还没有保存的物件<br><span style="font-size:11px">输入 /gen 描述 生成物件后自动保存</span></div>';
            return;
        }

        // 最新在前
        for (const a of [...assets].reverse()) {
            const card = document.createElement('div');
            card.className = 'asset-card';
            card.title = a.prompt || a.name;
            card.innerHTML = `
                <button class="asset-del" data-id="${a.id}">&times;</button>
                <div class="asset-swatch" style="background:${a.color}"></div>
                <div class="asset-name">${this._esc(a.name)}</div>
            `;

            // 点击放置
            card.addEventListener('click', (e) => {
                if (e.target.classList.contains('asset-del')) return;
                if (this._onPlace) this._onPlace(a);
            });

            // 删除按钮
            card.querySelector('.asset-del').addEventListener('click', (e) => {
                e.stopPropagation();
                this.remove(a.id);
            });

            grid.appendChild(card);
        }
    }

    _esc(s) {
        const div = document.createElement('div');
        div.textContent = s;
        return div.innerHTML;
    }
}

export { AssetLibrary };
