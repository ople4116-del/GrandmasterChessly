import Peer, { DataConnection } from 'peerjs';
import { Chess } from 'chess.js';
import { PieceColor } from '../types/chess';

export interface OnlineCallbacks {
  onStatusChange: (connected: boolean) => void;
  onRoomCreated: (roomId: string) => void;
  onGameStart: (data: {
    roomId: string;
    color: PieceColor;
    opponent: { name: string; elo: number };
    fen: string;
    whiteTime: number | null;
    blackTime: number | null;
  }) => void;
  onMove: (data: {
    fen: string;
    from: string;
    to: string;
    san: string;
    captured?: string;
    flags: string;
    history: string[];
    whiteTime: number | null;
    blackTime: number | null;
  }) => void;
  onGameOver: (data: { result: '1-0' | '0-1' | '1/2-1/2'; reason: string }) => void;
  onDrawOffer: () => void;
  onChat: (msg: { sender: string; text: string; time: string }) => void;
  onError: (message: string) => void;
}

function genRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export class PeerOnlineRelay {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private callbacks: OnlineCallbacks | null = null;
  private chess = new Chess();
  private roomId = '';
  private myColor: PieceColor = 'w';
  private whiteTime: number | null = null;
  private blackTime: number | null = null;
  private incSec = 0;

  setCallbacks(cb: OnlineCallbacks) {
    this.callbacks = cb;
  }

  destroy() {
    if (this.conn) {
      this.conn.close();
      this.conn = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }

  private setupConnection(
    conn: DataConnection,
    isHost: boolean,
    myInfo: { username: string; elo: number; initialSec: number; incSec: number },
    roomId: string
  ) {
    this.conn = conn;
    this.roomId = roomId;
    this.chess = new Chess();
    this.incSec = myInfo.incSec;
    this.whiteTime = myInfo.initialSec > 0 ? myInfo.initialSec : null;
    this.blackTime = myInfo.initialSec > 0 ? myInfo.initialSec : null;

    conn.on('open', () => {
      this.callbacks?.onStatusChange(true);
      if (isHost) {
        const hostColor: PieceColor = Math.random() < 0.5 ? 'w' : 'b';
        this.myColor = hostColor;
        conn.send({
          type: 'handshake',
          roomId,
          hostUsername: myInfo.username,
          hostElo: myInfo.elo,
          hostColor,
          initialSec: myInfo.initialSec,
          incSec: myInfo.incSec,
        });
      } else {
        conn.send({
          type: 'guest_hello',
          username: myInfo.username,
          elo: myInfo.elo,
        });
      }
    });

    conn.on('data', (raw: unknown) => {
      const msg = raw as Record<string, unknown>;
      if (msg.type === 'guest_hello' && isHost) {
        this.callbacks?.onGameStart({
          roomId: this.roomId,
          color: this.myColor,
          opponent: { name: String(msg.username), elo: Number(msg.elo) || 800 },
          fen: this.chess.fen(),
          whiteTime: this.whiteTime,
          blackTime: this.blackTime,
        });
      } else if (msg.type === 'handshake' && !isHost) {
        const hostColor = msg.hostColor as PieceColor;
        this.myColor = hostColor === 'w' ? 'b' : 'w';
        this.incSec = Number(msg.incSec) || 0;
        const initSec = Number(msg.initialSec) || 0;
        this.whiteTime = initSec > 0 ? initSec : null;
        this.blackTime = initSec > 0 ? initSec : null;
        this.callbacks?.onGameStart({
          roomId: String(msg.roomId),
          color: this.myColor,
          opponent: { name: String(msg.hostUsername), elo: Number(msg.hostElo) || 800 },
          fen: this.chess.fen(),
          whiteTime: this.whiteTime,
          blackTime: this.blackTime,
        });
      } else if (msg.type === 'move') {
        const move = this.chess.move({
          from: String(msg.from),
          to: String(msg.to),
          promotion: (msg.promotion as string) || 'q',
        });
        if (move) {
          this.whiteTime = msg.whiteTime as number | null;
          this.blackTime = msg.blackTime as number | null;
          this.callbacks?.onMove({
            fen: this.chess.fen(),
            from: move.from,
            to: move.to,
            san: move.san,
            captured: move.captured,
            flags: move.flags,
            history: this.chess.history(),
            whiteTime: this.whiteTime,
            blackTime: this.blackTime,
          });
          if (this.chess.isGameOver()) {
            if (this.chess.isCheckmate()) {
              this.callbacks?.onGameOver({
                result: move.color === 'w' ? '1-0' : '0-1',
                reason: 'Checkmate',
              });
            } else {
              this.callbacks?.onGameOver({
                result: '1/2-1/2',
                reason: this.chess.isStalemate() ? 'Stalemate' : 'Draw',
              });
            }
          }
        }
      } else if (msg.type === 'resign') {
        const oppColor = this.myColor === 'w' ? 'b' : 'w';
        this.callbacks?.onGameOver({
          result: oppColor === 'w' ? '0-1' : '1-0',
          reason: `${oppColor === 'w' ? 'White' : 'Black'} resigned`,
        });
      } else if (msg.type === 'draw_offer') {
        this.callbacks?.onDrawOffer();
      } else if (msg.type === 'draw_accept') {
        this.callbacks?.onGameOver({ result: '1/2-1/2', reason: 'Draw by agreement' });
      } else if (msg.type === 'chat') {
        this.callbacks?.onChat({
          sender: String(msg.sender),
          text: String(msg.text),
          time: String(msg.time),
        });
      }
    });

    conn.on('close', () => {
      this.callbacks?.onGameOver({
        result: this.myColor === 'w' ? '1-0' : '0-1',
        reason: 'Opponent disconnected',
      });
    });
  }

  createRoom(username: string, elo: number, initialSec: number, incSec: number) {
    this.destroy();
    const code = genRoomCode();
    const peer = new Peer(`gmchessly-rm-${code}`);
    this.peer = peer;

    peer.on('open', () => {
      this.callbacks?.onStatusChange(true);
      this.callbacks?.onRoomCreated(code);
    });

    peer.on('connection', (conn) => {
      this.setupConnection(conn, true, { username, elo, initialSec, incSec }, code);
    });

    peer.on('error', (err) => {
      this.callbacks?.onError(err.message || 'Peer connection error');
    });
  }

  joinRoom(roomId: string, username: string, elo: number) {
    this.destroy();
    const code = roomId.trim().toUpperCase();
    const peer = new Peer();
    this.peer = peer;

    peer.on('open', () => {
      this.callbacks?.onStatusChange(true);
      const conn = peer.connect(`gmchessly-rm-${code}`, { reliable: true });
      this.setupConnection(conn, false, { username, elo, initialSec: 0, incSec: 0 }, code);
    });

    peer.on('error', () => {
      this.callbacks?.onError(`Room ${code} not found or offline.`);
    });
  }

  joinMatchmaking(username: string, elo: number, initialSec: number, incSec: number) {
    this.destroy();
    const lobbyId = `gmchessly-q-${initialSec}-${incSec}`;
    const guestPeer = new Peer();
    this.peer = guestPeer;

    guestPeer.on('open', () => {
      this.callbacks?.onStatusChange(true);
      const conn = guestPeer.connect(lobbyId, { reliable: true });
      let connected = false;

      const fallbackTimer = window.setTimeout(() => {
        if (connected) return;
        conn.close();
        guestPeer.destroy();
        // Become host in the lobby slot
        const hostPeer = new Peer(lobbyId);
        this.peer = hostPeer;
        const roomCode = genRoomCode();
        hostPeer.on('connection', (incoming) => {
          this.setupConnection(incoming, true, { username, elo, initialSec, incSec }, roomCode);
        });
        hostPeer.on('error', () => {
          this.callbacks?.onError('Matchmaking slot busy — please try again.');
        });
      }, 2200);

      conn.on('open', () => {
        connected = true;
        window.clearTimeout(fallbackTimer);
        this.setupConnection(conn, false, { username, elo, initialSec, incSec }, lobbyId);
      });
    });

    guestPeer.on('error', () => {
      // If lobby peer is unavailable, host the lobby slot immediately
      guestPeer.destroy();
      const hostPeer = new Peer(lobbyId);
      this.peer = hostPeer;
      const roomCode = genRoomCode();
      hostPeer.on('open', () => {
        this.callbacks?.onStatusChange(true);
      });
      hostPeer.on('connection', (incoming) => {
        this.setupConnection(incoming, true, { username, elo, initialSec, incSec }, roomCode);
      });
    });
  }

  sendMove(
    from: string,
    to: string,
    promotion: string,
    whiteTime: number | null,
    blackTime: number | null
  ): boolean {
    if (!this.conn || !this.conn.open) return false;
    try {
      const move = this.chess.move({ from, to, promotion });
      if (!move) return false;

      let nextW = whiteTime;
      let nextB = blackTime;
      if (this.incSec > 0) {
        if (move.color === 'w' && nextW !== null) nextW += this.incSec;
        if (move.color === 'b' && nextB !== null) nextB += this.incSec;
      }
      this.whiteTime = nextW;
      this.blackTime = nextB;

      this.conn.send({
        type: 'move',
        from: move.from,
        to: move.to,
        promotion: move.promotion || 'q',
        whiteTime: nextW,
        blackTime: nextB,
      });

      this.callbacks?.onMove({
        fen: this.chess.fen(),
        from: move.from,
        to: move.to,
        san: move.san,
        captured: move.captured,
        flags: move.flags,
        history: this.chess.history(),
        whiteTime: nextW,
        blackTime: nextB,
      });

      if (this.chess.isGameOver()) {
        if (this.chess.isCheckmate()) {
          this.callbacks?.onGameOver({
            result: move.color === 'w' ? '1-0' : '0-1',
            reason: 'Checkmate',
          });
        } else {
          this.callbacks?.onGameOver({
            result: '1/2-1/2',
            reason: this.chess.isStalemate() ? 'Stalemate' : 'Draw',
          });
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  resign() {
    if (!this.conn || !this.conn.open) return;
    this.conn.send({ type: 'resign' });
    this.callbacks?.onGameOver({
      result: this.myColor === 'w' ? '0-1' : '1-0',
      reason: `${this.myColor === 'w' ? 'White' : 'Black'} resigned`,
    });
  }

  offerDraw() {
    this.conn?.send({ type: 'draw_offer' });
  }

  acceptDraw() {
    this.conn?.send({ type: 'draw_accept' });
    this.callbacks?.onGameOver({ result: '1/2-1/2', reason: 'Draw by agreement' });
  }

  sendChat(sender: string, text: string) {
    const msg = {
      sender,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    this.conn?.send({ type: 'chat', ...msg });
    this.callbacks?.onChat(msg);
  }
}
