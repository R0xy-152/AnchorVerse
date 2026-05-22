/**
 * AnchorVerse — WebSocket 客户端
 * 纯传输层：连接管理 + 自动重连 + 心跳 + pose 上报
 * 消息处理交给 roomState.dispatch()
 */

class MultiplayerClient {
    constructor() {
        this.ws = null;
        this.roomId = null;
        this.connected = false;
        this.reconnectAttempts = 0;
        this.maxReconnect = 8;
        this.poseTimer = null;
        this.pingTimer = null;
        this._joinPayload = {};
        this._onMessage = null;       // (msg) => roomState.dispatch(msg)
        this._onDisconnect = null;    // () => 断开回调
    }

    /** 设置消息处理器（唯一出口） */
    setOnMessage(fn) { this._onMessage = fn; }

    /** 设置断开回调 */
    setOnDisconnect(fn) { this._onDisconnect = fn; }

    /** 连接到房间 */
    connect(roomId, displayName, avatarColor) {
        this.roomId = roomId;
        this._joinPayload = {
            type: 'join_room',
            display_name: displayName || 'Player',
            avatar_color: avatarColor || '#6366f1',
        };
        this._open();
    }

    /** 发送消息 */
    send(data) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(data));
        }
    }

    /** 开始发送位置（每 50ms） */
    startPose(getPose) {
        this.stopPose();
        this.poseTimer = setInterval(() => {
            if (!this.connected) return;
            const pose = getPose();
            this.send({
                type: 'pose_update',
                position: pose.position,
                rotation: pose.rotation,
                animation: pose.animation || 'idle',
            });
        }, 50);
    }

    stopPose() {
        if (this.poseTimer) { clearInterval(this.poseTimer); this.poseTimer = null; }
    }

    /** 断开 */
    disconnect() {
        this.stopPose();
        if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
        this.reconnectAttempts = this.maxReconnect; // 阻止重连
        if (this.ws) { this.ws.close(); this.ws = null; }
        this.connected = false;
    }

    // ── 内部 ──────────────────────────────────────────────

    _open() {
        const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
        const url = `${protocol}//${location.host}/ws/room/${this.roomId}`;
        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
            this.reconnectAttempts = 0;
            this.send(this._joinPayload);
        };

        this.ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);
                this._route(msg);
            } catch (e) { /* ignore malformed */ }
        };

        this.ws.onclose = () => {
            this.connected = false;
            this.stopPose();
            if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
            if (this._onDisconnect) this._onDisconnect();
            this._tryReconnect();
        };
    }

    _route(msg) {
        if (msg.type === 'room_state') {
            this.connected = true;
            this._startPing();
        }
        if (msg.type === 'pong') return;

        if (this._onMessage) this._onMessage(msg);
    }

    _startPing() {
        if (this.pingTimer) clearInterval(this.pingTimer);
        this.pingTimer = setInterval(() => this.send({ type: 'ping' }), 10000);
    }

    _tryReconnect() {
        if (this.reconnectAttempts >= this.maxReconnect) return;
        const delay = Math.min(1000 * (this.reconnectAttempts + 1), 15000);
        this.reconnectAttempts++;
        setTimeout(() => { if (!this.connected) this._open(); }, delay);
    }
}

export { MultiplayerClient };
