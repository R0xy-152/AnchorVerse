/**
 * AnchorVerse — 卡牌渲染器
 * 纯 Canvas 绘制，不依赖 DOM / roomState
 */
import { SUIT_SYMBOLS, SUIT_COLORS } from './card-deck.js';

class CardRenderer {
    constructor(canvas) {
        this._canvas = canvas;
        this._ctx = canvas.getContext('2d');

        /** 布局常量 */
        this._cardW = 70;
        this._cardH = 100;
        this._cardRadius = 8;
        this._fanSpread = 48;
    }

    /** DPR 适配，返回逻辑尺寸 */
    resize() {
        const dpr = window.devicePixelRatio || 1;
        const w = window.innerWidth;
        const h = window.innerHeight;
        this._canvas.width = w * dpr;
        this._canvas.height = h * dpr;
        this._canvas.style.width = w + 'px';
        this._canvas.style.height = h + 'px';
        this._ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { cw: w, ch: h };
    }

    /**
     * 主渲染入口
     * @param {CardGameEngine} engine
     * @param {string} selfSessionId
     * @param {object} opts — { cw, ch, selectedCards, hoveredIndex, handSizes, users }
     */
    draw(engine, selfSessionId, opts) {
        const ctx = this._ctx;
        const { cw, ch, selectedCards, hoveredIndex, handSizes, users } = opts;

        ctx.clearRect(0, 0, cw, ch);

        this._drawBackground(ctx, cw, ch);

        if (!engine) {
            ctx.fillStyle = '#888';
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('等待游戏开始...', cw / 2, ch / 2);
            return;
        }

        this._drawHeader(ctx, cw, engine, selfSessionId, users);

        this._drawOtherPlayers(ctx, engine, selfSessionId, cw, users, handSizes);
        this._drawTable(ctx, engine, cw, ch);
        this._drawSelfHand(ctx, engine, selfSessionId, cw, ch, selectedCards, hoveredIndex);

        this._drawFooter(ctx, engine, cw, ch);
    }

    /**
     * 手牌扇形布局计算（纯数学）
     * @returns {Array<{x, y, w, h, rotation, lift}>}
     */
    layoutHand(hand, isSelf, cw, ch) {
        const count = hand.size;
        const layouts = [];

        if (count === 0) return layouts;

        if (isSelf) {
            const totalW = (count - 1) * this._fanSpread + this._cardW;
            const startX = (cw - totalW) / 2;
            const baseY = ch - 20;

            for (let i = 0; i < count; i++) {
                const x = startX + i * this._fanSpread;
                const t = (i - (count - 1) / 2) / Math.max(count - 1, 1);
                const rotation = t * 0.3;
                const lift = -Math.abs(t) * 30;
                layouts.push({
                    x, y: baseY + lift,
                    w: this._cardW, h: this._cardH,
                    rotation: rotation * (180 / Math.PI),
                    lift,
                });
            }
        } else {
            const totalW = (count - 1) * 18 + this._cardW * 0.7;
            const startX = (cw - totalW) / 2;
            for (let i = 0; i < count; i++) {
                layouts.push({
                    x: startX + i * 18,
                    y: 60,
                    w: this._cardW * 0.7, h: this._cardH * 0.7,
                    rotation: 0, lift: 0,
                });
            }
        }

        return layouts;
    }

    // ── 内部 ──────────────────────────────────────────────

    _drawBackground(ctx, cw, ch) {
        const bg = ctx.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
        bg.addColorStop(0, '#1a1a2e');
        bg.addColorStop(1, '#0a0a14');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cw, ch);
    }

    _drawHeader(ctx, cw, engine, selfSessionId, users) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🃏 卡牌桌', cw / 2, 36);

        if (engine.phase === 'playing') {
            const cp = engine.currentPlayer;
            const user = users ? users.get(cp) : null;
            const name = user ? user.displayName : (cp?.slice(0, 8) || '?');
            const isMe = cp === selfSessionId;
            ctx.fillStyle = isMe ? '#7c3aed' : '#888';
            ctx.font = '14px sans-serif';
            ctx.fillText(`${isMe ? '你的' : (name + ' 的')}回合`, cw / 2, 58);
        }
    }

    _drawSelfHand(ctx, engine, selfSessionId, cw, ch, selectedCards, hoveredIndex) {
        const hand = engine.getHand(selfSessionId);
        if (!hand || hand.size === 0) return;

        const layouts = this.layoutHand(hand, true, cw, ch);

        for (let i = 0; i < hand.cards.length; i++) {
            const card = hand.cards[i];
            const l = layouts[i];
            const isHovered = i === hoveredIndex;
            const isSelected = selectedCards && selectedCards.has(card.id);

            ctx.save();
            const liftY = isSelected ? -20 : (isHovered ? -10 : 0);
            const cx = l.x + l.w / 2;
            const cy = l.y + l.h / 2 + liftY;
            ctx.translate(cx, cy);
            ctx.rotate(l.rotation * Math.PI / 180);

            this._drawCard(ctx, -l.w / 2, -l.h / 2, l.w, l.h, card, isSelected);

            ctx.restore();
        }
    }

    _drawOtherPlayers(ctx, engine, selfSessionId, cw, users, handSizes) {
        const playerIds = engine.players.filter(pid => pid !== selfSessionId);

        const totalW = playerIds.length * 180;
        const startX = (cw - totalW) / 2;

        for (let i = 0; i < playerIds.length; i++) {
            const pid = playerIds[i];
            const user = users ? users.get(pid) : null;
            const name = user ? user.displayName : pid?.slice(0, 8);
            const color = user ? user.color : '#666';
            const hand = engine.getHand(pid);
            const cx = startX + i * 180 + 90;
            const cy = 110;
            const isTurn = pid === engine.currentPlayer;

            ctx.save();
            ctx.fillStyle = color;
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText((isTurn ? '▶ ' : '') + name, cx, cy - 15);

            const count = hand ? hand.size : (handSizes ? (handSizes[pid] || 0) : 0);
            ctx.fillStyle = '#888';
            ctx.font = '11px sans-serif';
            ctx.fillText(count + ' 张', cx, cy + 10);

            if (hand && hand.size > 0) {
                const startX2 = cx - Math.min(hand.size * 12, 40);
                for (let j = 0; j < Math.min(hand.size, 5); j++) {
                    this._drawCard(ctx, startX2 + j * 12, cy + 18, 28, 40,
                        { faceUp: false, id: 'back' }, false);
                }
            }

            ctx.restore();
        }
    }

    _drawTable(ctx, engine, cw, ch) {
        const cx = cw / 2;
        const cy = ch / 2 + 20;

        if (engine.tableCards && engine.tableCards.length > 0) {
            const count = engine.tableCards.length;
            const totalW = (count - 1) * 30 + this._cardW;
            const startX = cx - totalW / 2;

            for (let i = 0; i < count; i++) {
                this._drawCard(ctx, startX + i * 30, cy - this._cardH / 2,
                    this._cardW, this._cardH, engine.tableCards[i], false);
            }
        }

        if (engine.discardPile.length > 0) {
            const topCard = engine.discardPile[engine.discardPile.length - 1];
            const pileX = cx + 160;
            const pileY = cy - this._cardH / 2;
            for (let i = 0; i < Math.min(3, engine.discardPile.length); i++) {
                this._drawCard(ctx, pileX - i * 2, pileY - i * 2, this._cardW * 0.8, this._cardH * 0.8,
                    { faceUp: false, id: 'discard_back' }, false);
            }
            this._drawCard(ctx, pileX + 4, pileY + 4, this._cardW * 0.8, this._cardH * 0.8, topCard, false);
            ctx.fillStyle = '#888';
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('弃牌堆', pileX, pileY + this._cardH * 0.8 + 20);
        }

        if (engine.deck && engine.deck.remaining > 0) {
            const deckX = cx - 200;
            const deckY = cy - this._cardH / 2;
            for (let i = 0; i < Math.min(3, engine.deck.remaining); i++) {
                this._drawCard(ctx, deckX - i * 2, deckY - i * 2, this._cardW * 0.8, this._cardH * 0.8,
                    { faceUp: false, id: 'deck_back' }, false);
            }
            ctx.fillStyle = '#888';
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('牌堆', deckX, deckY + this._cardH * 0.8 + 20);
        }
    }

    _drawCard(ctx, x, y, w, h, card, selected) {
        const r = this._cardRadius;

        ctx.save();

        ctx.shadowColor = selected ? 'rgba(124,58,237,0.8)' : 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = selected ? 16 : 6;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = selected ? 0 : 2;

        this._roundRect(ctx, x, y, w, h, r);

        if (card.faceUp === false) {
            const grad = ctx.createLinearGradient(x, y, x + w, y + h);
            grad.addColorStop(0, '#2d1f5e');
            grad.addColorStop(0.5, '#4c2d8f');
            grad.addColorStop(1, '#2d1f5e');
            ctx.fillStyle = grad;
            ctx.fill();

            ctx.shadowColor = 'transparent';
            ctx.strokeStyle = 'rgba(255,255,255,0.15)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.save();
            ctx.beginPath();
            ctx.rect(x + 4, y + 4, w - 8, h - 8);
            ctx.clip();
            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            const cx = x + w / 2, cy2 = y + h / 2;
            for (let a = 0; a < 8; a++) {
                const angle = (a / 8) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(cx, cy2);
                ctx.arc(cx, cy2, Math.min(w, h) * 0.35, angle, angle + 0.3);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();

            ctx.save();
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            const dCX = x + w / 2, dCY = y + h / 2, dS = Math.min(w, h) * 0.2;
            ctx.beginPath();
            ctx.moveTo(dCX, dCY - dS);
            ctx.lineTo(dCX + dS, dCY);
            ctx.lineTo(dCX, dCY + dS);
            ctx.lineTo(dCX - dS, dCY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        } else {
            ctx.fillStyle = '#fafafa';
            ctx.fill();
            ctx.shadowColor = 'transparent';
            ctx.strokeStyle = 'rgba(0,0,0,0.15)';
            ctx.lineWidth = 1;
            ctx.stroke();

            const color = card.color || SUIT_COLORS[card.suit] || '#111';
            const symbol = card.symbol || SUIT_SYMBOLS[card.suit] || '';
            const rank = card.rank || '?';
            const fs = Math.max(10, w * 0.2);

            ctx.fillStyle = color;
            ctx.font = `bold ${fs}px sans-serif`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(rank, x + 6, y + 4);
            ctx.font = `${fs * 0.7}px sans-serif`;
            ctx.fillText(symbol, x + 6, y + 4 + fs);

            ctx.fillStyle = color;
            ctx.font = `${w * 0.5}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(symbol, x + w / 2, y + h / 2);

            ctx.save();
            ctx.translate(x + w - 6, y + h - 4);
            ctx.rotate(Math.PI);
            ctx.fillStyle = color;
            ctx.font = `bold ${fs}px sans-serif`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(rank, 0, 0);
            ctx.font = `${fs * 0.7}px sans-serif`;
            ctx.fillText(symbol, 0, fs);
            ctx.restore();
        }

        ctx.restore();
    }

    _drawFooter(ctx, engine, cw, ch) {
        if (engine.deck) {
            ctx.fillStyle = '#666';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(`牌堆: ${engine.deck.remaining} 张 | 弃牌: ${engine.discardPile.length} 张`, cw - 20, ch - 20);
        }
    }

    _roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }
}

export { CardRenderer };
