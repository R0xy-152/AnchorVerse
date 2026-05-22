/**
 * AnchorVerse — RoomState
 * 客户端单一状态源 + 事件总线
 * 所有服务端同步的数据集中存储于此，各模块订阅事件读取
 */

class RoomState {
    constructor() {
        // ── 身份 ──
        this.selfSessionId = null;
        this.isHost = false;

        // ── 房间 ──
        this.roomId = null;
        this.sceneId = null;
        this.worldTemplate = null;
        this.worldConfig = null;
        this.hostSessionId = null;
        this.hostName = null;

        // ── 用户 (纯数据, 不含 3D 对象) ──
        // Map<sessionId, { displayName, color, position:[x,y,z], rotation:[x,y,z,w], animation, isHost }>
        this.users = new Map();

        // ── 物件 (纯数据) ──
        // Map<objId, { assetKey, position:[x,y,z], rotation:[x,y,z,w], placedBy }>
        this.objects = new Map();

        // ── 卡牌游戏 ──
        this.cardGame = null;
        this.cardPlayers = null;  // [{ session_id, display_name, avatar_color }]

        // ── 事件监听器 ──
        this._listeners = new Map();
    }

    // ── 事件总线 ──────────────────────────────────────────

    on(event, fn) {
        if (!this._listeners.has(event)) this._listeners.set(event, []);
        this._listeners.get(event).push(fn);
    }

    off(event, fn) {
        const fns = this._listeners.get(event);
        if (fns) {
            const idx = fns.indexOf(fn);
            if (idx >= 0) fns.splice(idx, 1);
        }
    }

    _emit(event, data) {
        const fns = this._listeners.get(event);
        if (!fns) return;
        for (const fn of fns) fn(data);
    }

    // ── WS 消息分发 ──────────────────────────────────────

    /** 处理所有服务端→客户端 WS 消息 */
    dispatch(msg) {
        switch (msg.type) {

            case 'room_state':
                this.selfSessionId = msg.session_id;
                this.isHost = msg.is_host;
                this.roomId = msg.room_id;
                this.sceneId = msg.scene_id;
                this.worldTemplate = msg.world_template;
                this.worldConfig = msg.world_config;
                this.hostSessionId = msg.host_session_id;

                this.users.clear();
                for (const u of msg.users) {
                    this.users.set(u.session_id, {
                        displayName: u.display_name,
                        color: u.avatar_color,
                        position: u.position || [0, 1.6, 0],
                        rotation: u.rotation || [0, 0, 0, 1],
                        animation: u.animation || 'idle',
                        isHost: u.is_host,
                    });
                }

                this.objects.clear();
                if (msg.objects) {
                    for (const o of msg.objects) {
                        this.objects.set(o.obj_id, {
                            assetKey: o.asset_key,
                            position: o.position,
                            rotation: o.rotation,
                            placedBy: o.placed_by,
                        });
                    }
                }

                this._emit('identity_ready', {
                    selfSessionId: this.selfSessionId,
                    isHost: this.isHost,
                });
                this._emit('room_ready', {
                    roomId: this.roomId,
                    sceneId: this.sceneId,
                    worldConfig: this.worldConfig,
                    users: msg.users,
                    objects: msg.objects,
                });
                break;

            case 'user_joined': {
                const uj = {
                    displayName: msg.display_name,
                    color: msg.avatar_color,
                    position: [0, 1.6, 0],
                    rotation: [0, 0, 0, 1],
                    animation: 'idle',
                    isHost: false,
                };
                this.users.set(msg.session_id, uj);
                this._emit('user_joined', {
                    sessionId: msg.session_id,
                    displayName: msg.display_name,
                    color: msg.avatar_color,
                });
                break;
            }

            case 'user_left':
                this.users.delete(msg.session_id);
                this._emit('user_left', {
                    sessionId: msg.session_id,
                    displayName: msg.display_name,
                });
                break;

            case 'pose_broadcast':
                for (const u of msg.users) {
                    const existing = this.users.get(u.session_id);
                    if (existing) {
                        if (u.position) existing.position = u.position;
                        if (u.rotation) existing.rotation = u.rotation;
                        if (u.animation) existing.animation = u.animation;
                    }
                }
                // 高频事件，不发 emit — 模块在 tick() 中直接读 this.users
                break;

            case 'chat_broadcast':
                this._emit('chat_received', {
                    sessionId: msg.session_id,
                    displayName: msg.display_name,
                    text: msg.text,
                });
                break;

            case 'host_changed':
                this.hostSessionId = msg.host_session_id;

                // 更新用户 isHost 标记
                for (const [sid, u] of this.users) {
                    u.isHost = (sid === msg.host_session_id);
                }
                this.isHost = (msg.host_session_id === this.selfSessionId);

                this._emit('host_changed', {
                    hostSessionId: msg.host_session_id,
                    hostName: msg.host_name,
                    isSelfHost: this.isHost,
                });
                break;

            case 'object_placed': {
                const op = {
                    assetKey: msg.asset_key,
                    position: msg.position,
                    rotation: msg.rotation,
                    placedBy: msg.placed_by,
                };
                this.objects.set(msg.obj_id, op);
                this._emit('object_placed', {
                    objId: msg.obj_id,
                    assetKey: msg.asset_key,
                    position: msg.position,
                    rotation: msg.rotation,
                    placedBy: msg.placed_by,
                });
                break;
            }

            case 'object_removed':
                this.objects.delete(msg.obj_id);
                this._emit('object_removed', { objId: msg.obj_id });
                break;

            case 'object_moved': {
                const existingObj = this.objects.get(msg.obj_id);
                if (existingObj) {
                    existingObj.position = msg.position;
                    existingObj.rotation = msg.rotation;
                }
                this._emit('object_moved', {
                    objId: msg.obj_id,
                    position: msg.position,
                    rotation: msg.rotation,
                });
                break;
            }

            case 'card_game_state':
                this.cardGame = msg.state;
                this.cardPlayers = msg.players;
                this._emit('card_state_updated', {
                    state: msg.state,
                    players: msg.players,
                });
                break;

            case 'card_dealt':
                this._emit('card_dealt', {
                    hand: msg.hand,
                    table: msg.table,
                });
                break;

            case 'card_played':
                this._emit('card_played', {
                    sessionId: msg.session_id,
                    cardId: msg.card_id,
                    card: msg.card,
                    currentPlayer: msg.current_player,
                    turnIndex: msg.turn_index,
                });
                break;

            case 'card_drawn':
                this._emit('card_drawn', {
                    sessionId: msg.session_id,
                    card: msg.card,
                });
                break;

            case 'chess_move_broadcast':
                this._emit('chess_move_received', {
                    fromSquare: msg.from_square,
                    toSquare: msg.to_square,
                    promotionPiece: msg.promotion_piece,
                });
                break;

            case 'voice_offer':
            case 'voice_answer':
            case 'voice_ice':
                this._emit(msg.type, {
                    fromSessionId: msg.from_session_id,
                    payload: msg.payload,
                });
                break;

            case 'emote_broadcast':
                this._emit('emote_received', {
                    sessionId: msg.session_id,
                    emote: msg.emote,
                });
                break;

            case 'kicked':
                this._emit('kicked', { message: msg.message });
                break;

            case 'error':
                this._emit('error', { message: msg.message });
                break;

            default:
                break;
        }
    }
}

// 单例导出
const roomState = new RoomState();
export { RoomState, roomState };
