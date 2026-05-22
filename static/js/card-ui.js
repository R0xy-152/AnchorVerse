/**
 * AnchorVerse — 卡牌游戏 UI
 * Canvas 渲染手牌 + 桌面 + 多人同步
 * 从 roomState 读取玩家信息和游戏状态
 */
import { Card, Deck, Hand, CardGameEngine } from './card-deck.js';
import { roomState } from './room-state.js';
import { CardRenderer } from './card-renderer.js';

class CardTableUI {
    constructor(onAction) {
        /** (action, data) => WS 回调 */
        this._onAction = onAction;
        this._panel = null;
        this._canvas = null;
        this._ctx = null;

        /** 游戏引擎 */
        this._engine = null;

        /** 选中卡片 */
        this._selectedCards = new Set();

        /** 可见性 */
        this.visible = false;

        /** 他人手牌大小 */
        this._handSizes = {};

        /** 动画 */
        this._animations = [];

        /** hover */
        this._hoveredIndex = -1;
        this._cw = 0;
        this._ch = 0;

        /** 渲染器 */
        this._renderer = null;

        // 订阅 roomState 事件
        roomState.on('card_state_updated', (data) => this._onStateUpdated(data));
        roomState.on('card_dealt', (data) => this.onDeal(data));
        roomState.on('card_played', (data) => this.onCardPlayed(data));
        roomState.on('card_drawn', (data) => this.onCardDrawn(data));
    }

    // ── 挂载 / 销毁 ──────────────────────────────────────────

    mount() {
        if (this._panel) return;

        const panel = document.createElement('div');
        panel.id = 'card-table-panel';
        panel.innerHTML = `
            <style>
                #card-table-panel {
                    position: fixed; inset: 0; z-index: 110; display: none;
                    background: rgba(10,10,20,0.92);
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                }
                #card-table-panel.visible { display: block; }
                #card-table-canvas {
                    display: block; width: 100%; height: 100%;
                }
                #card-controls {
                    position: fixed; bottom: 24px; right: 24px; z-index: 111;
                    display: flex; flex-direction: column; gap: 8px;
                }
                #card-controls button {
                    width: 100px; padding: 8px 14px; border-radius: 8px; border: none;
                    background: #7c3aed; color: #fff; font-size: 13px; font-weight: 600;
                    cursor: pointer; transition: background 0.15s;
                }
                #card-controls button:hover { background: #6d28d9; }
                #card-controls button.secondary { background: rgba(255,255,255,0.1); }
                #card-controls button.secondary:hover { background: rgba(255,255,255,0.2); }
                #card-controls button:disabled { background: #333; color: #666; cursor: default; }
                #card-hint {
                    position: fixed; bottom: 140px; left: 50%; transform: translateX(-50%);
                    color: rgba(255,255,255,0.5); font-size: 12px; z-index: 111;
                    pointer-events: none;
                }
            </style>
            <canvas id="card-table-canvas"></canvas>
            <div id="card-controls">
                <button id="card-btn-deal">发牌</button>
                <button id="card-btn-shuffle">洗牌</button>
                <button id="card-btn-reset" class="secondary">重置</button>
                <button id="card-btn-close" class="secondary">关闭</button>
            </div>
            <div id="card-hint">点击手牌选中，再次点击打出</div>
        `;
        document.body.appendChild(panel);
        this._panel = panel;

        this._canvas = document.getElementById('card-table-canvas');
        this._ctx = this._canvas.getContext('2d');
        this._renderer = new CardRenderer(this._canvas);

        this._canvas.addEventListener('click', (e) => this._onClick(e));
        this._canvas.addEventListener('mousemove', (e) => this._onHover(e));

        document.getElementById('card-btn-deal').addEventListener('click', () => {
            this._onAction('card_deal', {});
        });
        document.getElementById('card-btn-shuffle').addEventListener('click', () => {
            this._onAction('card_shuffle', {});
        });
        document.getElementById('card-btn-reset').addEventListener('click', () => {
            this._onAction('card_reset', {});
        });
        document.getElementById('card-btn-close').addEventListener('click', () => {
            this.hide();
        });

        this._resize();
        window.addEventListener('resize', () => this._resize());
    }

    _resize() {
        if (!this._canvas || !this._renderer) return;
        const { cw, ch } = this._renderer.resize();
        this._cw = cw;
        this._ch = ch;
        if (this.visible) this._draw();
    }

    // ── 显示 / 隐藏 ──────────────────────────────────────────

    show() {
        if (!this._panel) this.mount();
        this.visible = true;
        this._panel.classList.add('visible');
        this._resize();
        this._draw();
        this._onAction('card_init', {});
    }

    hide() {
        this.visible = false;
        if (this._panel) this._panel.classList.remove('visible');
    }

    toggle() {
        if (this.visible) this.hide();
        else this.show();
    }

    // ── 状态同步 ──────────────────────────────────────────────

    _onStateUpdated(data) {
        // 初始化/更新引擎
        const playerIds = data.players.map(p => p.session_id);
        if (!this._engine) {
            this._engine = new CardGameEngine(playerIds, {});
        } else {
            this._engine.players = playerIds;
        }
        // 加载状态
        this._loadEngineState(data.state);
        this._selectedCards.clear();
        if (this.visible) this._draw();
    }

    _loadEngineState(state) {
        const eng = this._engine;
        if (!eng) return;
        eng.phase = state.phase;
        eng.turnIndex = state.turn_index;
        if (state.tableCards) {
            eng.tableCards = state.tableCards.map(c => {
                const card = new Card(c.suit, c.rank);
                card.faceUp = c.faceUp !== false;
                return card;
            });
        }
        if (state.discard_top) {
            const c = state.discard_top;
            const card = new Card(c.suit, c.rank);
            card.faceUp = true;
            if (eng.discardPile.length > 0) {
                eng.discardPile[eng.discardPile.length - 1] = card;
            } else {
                eng.discardPile.push(card);
            }
        }
        if (state.hands) {
            for (const [pid, cards] of Object.entries(state.hands)) {
                if (pid === roomState.selfSessionId) continue;
                if (typeof cards === 'number') {
                    this._handSizes[pid] = cards;
                } else if (Array.isArray(cards)) {
                    this._handSizes[pid] = cards.length;
                    const hand = eng.getHand(pid);
                    if (hand) {
                        hand.clear();
                        for (const c of cards) {
                            const card = new Card(c.suit, c.rank);
                            card.faceUp = false;
                            hand.add(card);
                        }
                    }
                }
            }
        }
    }

    onDeal(data) {
        if (!this._engine) return;
        this._engine.phase = 'playing';
        const hand = this._engine.getHand(roomState.selfSessionId);
        if (hand && data.hand) {
            hand.clear();
            for (const c of data.hand) {
                hand.add(new Card(c.suit, c.rank));
            }
        }
        if (data.table) {
            this._engine.tableCards = data.table.map(c => {
                const card = new Card(c.suit, c.rank);
                card.faceUp = c.faceUp !== false;
                return card;
            });
        }
        this._selectedCards.clear();
        if (this.visible) this._draw();
    }

    onCardPlayed(data) {
        if (!this._engine) return;
        const hand = this._engine.getHand(data.sessionId);
        if (hand) {
            hand.remove(data.cardId);
        }
        if (data.sessionId !== roomState.selfSessionId && this._handSizes[data.sessionId] > 0) {
            this._handSizes[data.sessionId]--;
        }
        if (data.card) {
            const c = data.card;
            const card = new Card(c.suit, c.rank);
            card.faceUp = true;
            this._engine.discardPile.push(card);
        }
        if (data.turnIndex !== undefined) {
            this._engine.turnIndex = data.turnIndex;
        }
        if (this._engine.currentPlayer !== data.currentPlayer && data.currentPlayer) {
            this._engine.turnIndex = this._engine.players.indexOf(data.currentPlayer);
        }
        if (this.visible) this._draw();
    }

    onCardDrawn(data) {
        if (!this._engine) return;
        if (data.sessionId === roomState.selfSessionId && data.card) {
            const hand = this._engine.getHand(data.sessionId);
            if (hand) {
                const card = new Card(data.card.suit, data.card.rank);
                card.faceUp = data.card.faceUp !== false;
                hand.add(card);
            }
        } else {
            this._handSizes[data.sessionId] = (this._handSizes[data.sessionId] || 0) + 1;
        }
        if (this.visible) this._draw();
    }

    // ── 交互 ──────────────────────────────────────────────────

    _onClick(e) {
        if (!this._engine || !this.visible) return;

        const mx = e.clientX;
        const my = e.clientY;

        const hand = this._engine.getHand(roomState.selfSessionId);
        if (hand && hand.size > 0) {
            const layouts = this._renderer.layoutHand(hand, true, this._cw, this._ch);
            for (let i = layouts.length - 1; i >= 0; i--) {
                const l = layouts[i];
                if (mx >= l.x && mx <= l.x + l.w && my >= l.y && my <= l.y + l.h) {
                    this._onCardClick(hand.cards[i], i);
                    return;
                }
            }
        }

        this._selectedCards.clear();
        this._draw();
    }

    _onCardClick(card, index) {
        const cardId = card.id;
        if (this._selectedCards.has(cardId)) {
            this._selectedCards.delete(cardId);
            this._onAction('card_play', { card_id: cardId });
        } else {
            if (this._selectedCards.size >= 3) {
                this._selectedCards.clear();
            }
            this._selectedCards.add(cardId);
        }
        this._draw();
    }

    _onHover(e) {
        const prev = this._hoveredIndex;
        this._hoveredIndex = -1;

        if (!this._engine || !this.visible) return;
        const hand = this._engine.getHand(roomState.selfSessionId);
        if (!hand || hand.size === 0) return;

        const layouts = this._layoutHand(hand, true);
        const mx = e.clientX, my = e.clientY;

        for (let i = layouts.length - 1; i >= 0; i--) {
            const l = layouts[i];
            if (mx >= l.x && mx <= l.x + l.w && my >= l.y && my <= l.y + l.h) {
                this._hoveredIndex = i;
                break;
            }
        }

        if (prev !== this._hoveredIndex) {
            this._draw();
            if (this._hoveredIndex >= 0) {
                this._canvas.style.cursor = 'pointer';
            } else {
                this._canvas.style.cursor = 'default';
            }
        }
    }

    // ── 渲染 ─────────────────────────────────────────────────

    _draw() {
        if (!this._renderer) return;
        this._renderer.draw(this._engine, roomState.selfSessionId, {
            cw: this._cw,
            ch: this._ch,
            selectedCards: this._selectedCards,
            hoveredIndex: this._hoveredIndex,
            handSizes: this._handSizes,
            users: roomState.users,
        });
    }

    tick() {
        for (let i = this._animations.length - 1; i >= 0; i--) {
            const anim = this._animations[i];
            anim.progress += 0.016;
            if (anim.progress >= 1) {
                this._animations.splice(i, 1);
            }
        }
        if (this.visible && this._animations.length > 0) {
            this._draw();
        }
    }
}

export { CardTableUI };
