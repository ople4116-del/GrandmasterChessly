import express from 'express';
import http from 'http';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server, Socket } from 'socket.io';
import { Chess } from 'chess.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, '../data/db.json');

interface PlayerStat {
  username: string;
  blitz: number;
  wins: number;
  losses: number;
  draws: number;
}

interface DbStore {
  players: Record<string, PlayerStat>;
}

function loadDb(): DbStore {
  try {
    if (fs.existsSync(DB_PATH)) {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    }
  } catch {
    // ignore
  }
  const initial: DbStore = {
    players: {},
  };
  saveDb(initial);
  return initial;
}

function saveDb(db: DbStore) {
  try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  } catch {
    // ignore
  }
}

function updateElo(whiteName: string, blackName: string, result: '1-0' | '0-1' | '1/2-1/2') {
  const db = loadDb();
  if (!db.players[whiteName]) {
    db.players[whiteName] = { username: whiteName, blitz: 800, wins: 0, losses: 0, draws: 0 };
  }
  if (!db.players[blackName]) {
    db.players[blackName] = { username: blackName, blitz: 800, wins: 0, losses: 0, draws: 0 };
  }

  const w = db.players[whiteName];
  const b = db.players[blackName];
  const K = 24;
  const expectedW = 1 / (1 + Math.pow(10, (b.blitz - w.blitz) / 400));
  const scoreW = result === '1-0' ? 1 : result === '1/2-1/2' ? 0.5 : 0;

  w.blitz = Math.round(w.blitz + K * (scoreW - expectedW));
  b.blitz = Math.round(b.blitz + K * (1 - scoreW - (1 - expectedW)));

  if (result === '1-0') {
    w.wins++;
    b.losses++;
  } else if (result === '0-1') {
    b.wins++;
    w.losses++;
  } else {
    w.draws++;
    b.draws++;
  }

  saveDb(db);
  return { whiteElo: w.blitz, blackElo: b.blitz };
}

interface RoomPlayer {
  socketId: string;
  username: string;
  elo: number;
}

interface GameRoom {
  roomId: string;
  chess: Chess;
  white: RoomPlayer | null;
  black: RoomPlayer | null;
  initialSeconds: number;
  incrementSeconds: number;
  whiteTime: number | null;
  blackTime: number | null;
  active: boolean;
}

interface QueueEntry {
  socketId: string;
  username: string;
  elo: number;
  initialSeconds: number;
  incrementSeconds: number;
}

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
});

const rooms = new Map<string, GameRoom>();
const queue: QueueEntry[] = [];

function genRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, activeRooms: rooms.size });
});

app.get('/api/live-games', (_req, res) => {
  const active = Array.from(rooms.values())
    .filter((r) => r.active && r.white && r.black)
    .map((r) => ({
      roomId: r.roomId,
      white: r.white!.username,
      black: r.black!.username,
      whiteElo: r.white!.elo,
      blackElo: r.black!.elo,
      fen: r.chess.fen(),
      movesCount: r.chess.history().length,
    }));
  res.json(active);
});

app.get('/api/leaderboard', (_req, res) => {
  const db = loadDb();
  const sorted = Object.values(db.players)
    .sort((a, b) => b.blitz - a.blitz)
    .slice(0, 25);
  res.json(sorted);
});

const CLIENT_DIST = path.join(__dirname, '../../client/dist');
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

function startRoomGame(room: GameRoom) {
  if (!room.white || !room.black) return;
  room.active = true;
  const fen = room.chess.fen();

  io.to(room.white.socketId).emit('game:start', {
    roomId: room.roomId,
    color: 'w',
    opponent: { name: room.black.username, elo: room.black.elo },
    fen,
    whiteTime: room.whiteTime,
    blackTime: room.blackTime,
  });

  io.to(room.black.socketId).emit('game:start', {
    roomId: room.roomId,
    color: 'b',
    opponent: { name: room.white.username, elo: room.white.elo },
    fen,
    whiteTime: room.whiteTime,
    blackTime: room.blackTime,
  });
}

function endRoomGame(room: GameRoom, result: '1-0' | '0-1' | '1/2-1/2', reason: string) {
  if (!room.active) return;
  room.active = false;

  let newElos = { whiteElo: room.white?.elo || 800, blackElo: room.black?.elo || 800 };
  if (room.white && room.black) {
    newElos = updateElo(room.white.username, room.black.username, result);
  }

  if (room.white) {
    io.to(room.white.socketId).emit('game:over', { result, reason, newElo: newElos.whiteElo });
  }
  if (room.black) {
    io.to(room.black.socketId).emit('game:over', { result, reason, newElo: newElos.blackElo });
  }
}

io.on('connection', (socket: Socket) => {
  socket.on('queue:join', (data: { username: string; elo: number; initialSeconds: number; incrementSeconds: number }) => {
    const idx = queue.findIndex((q) => q.socketId === socket.id);
    if (idx !== -1) queue.splice(idx, 1);

    const matchIdx = queue.findIndex(
      (q) =>
        q.socketId !== socket.id &&
        q.initialSeconds === data.initialSeconds &&
        q.incrementSeconds === data.incrementSeconds
    );

    if (matchIdx !== -1) {
      const opponent = queue.splice(matchIdx, 1)[0];
      const roomId = genRoomCode();
      const whiteFirst = Math.random() < 0.5;
      const whitePlayer = whiteFirst
        ? { socketId: socket.id, username: data.username, elo: data.elo }
        : { socketId: opponent.socketId, username: opponent.username, elo: opponent.elo };
      const blackPlayer = whiteFirst
        ? { socketId: opponent.socketId, username: opponent.username, elo: opponent.elo }
        : { socketId: socket.id, username: data.username, elo: data.elo };

      const room: GameRoom = {
        roomId,
        chess: new Chess(),
        white: whitePlayer,
        black: blackPlayer,
        initialSeconds: data.initialSeconds,
        incrementSeconds: data.incrementSeconds,
        whiteTime: data.initialSeconds > 0 ? data.initialSeconds : null,
        blackTime: data.initialSeconds > 0 ? data.initialSeconds : null,
        active: false,
      };
      rooms.set(roomId, room);
      socket.join(roomId);
      io.sockets.sockets.get(opponent.socketId)?.join(roomId);
      startRoomGame(room);
    } else {
      queue.push({
        socketId: socket.id,
        username: data.username,
        elo: data.elo,
        initialSeconds: data.initialSeconds,
        incrementSeconds: data.incrementSeconds,
      });
    }
  });

  socket.on('queue:leave', () => {
    const idx = queue.findIndex((q) => q.socketId === socket.id);
    if (idx !== -1) queue.splice(idx, 1);
  });

  socket.on('room:create', (data: { username: string; elo: number; initialSeconds: number; incrementSeconds: number }) => {
    const roomId = genRoomCode();
    const room: GameRoom = {
      roomId,
      chess: new Chess(),
      white: { socketId: socket.id, username: data.username, elo: data.elo },
      black: null,
      initialSeconds: data.initialSeconds,
      incrementSeconds: data.incrementSeconds,
      whiteTime: data.initialSeconds > 0 ? data.initialSeconds : null,
      blackTime: data.initialSeconds > 0 ? data.initialSeconds : null,
      active: false,
    };
    rooms.set(roomId, room);
    socket.join(roomId);
    socket.emit('room:created', { roomId });
  });

  socket.on('room:join', (data: { roomId: string; username: string; elo: number }) => {
    const room = rooms.get(data.roomId.toUpperCase());
    if (!room || room.black) return;
    room.black = { socketId: socket.id, username: data.username, elo: data.elo };
    socket.join(room.roomId);
    startRoomGame(room);
  });

  socket.on('game:move', (data: { roomId: string; from: string; to: string; promotion?: string }) => {
    const room = rooms.get(data.roomId);
    if (!room || !room.active) return;

    const turn = room.chess.turn();
    const expectedSocket = turn === 'w' ? room.white?.socketId : room.black?.socketId;
    if (socket.id !== expectedSocket) return;

    try {
      const move = room.chess.move({
        from: data.from,
        to: data.to,
        promotion: data.promotion || 'q',
      });
      if (!move) return;

      if (room.incrementSeconds > 0) {
        if (move.color === 'w' && room.whiteTime !== null) room.whiteTime += room.incrementSeconds;
        if (move.color === 'b' && room.blackTime !== null) room.blackTime += room.incrementSeconds;
      }

      io.to(room.roomId).emit('game:move', {
        fen: room.chess.fen(),
        from: move.from,
        to: move.to,
        san: move.san,
        captured: move.captured,
        flags: move.flags,
        history: room.chess.history(),
        whiteTime: room.whiteTime,
        blackTime: room.blackTime,
      });

      if (room.chess.isGameOver()) {
        if (room.chess.isCheckmate()) {
          endRoomGame(room, move.color === 'w' ? '1-0' : '0-1', 'Checkmate');
        } else {
          endRoomGame(room, '1/2-1/2', room.chess.isStalemate() ? 'Stalemate' : 'Draw');
        }
      }
    } catch {
      // invalid move
    }
  });

  socket.on('game:resign', (data: { roomId: string }) => {
    const room = rooms.get(data.roomId);
    if (!room || !room.active) return;
    const isWhite = room.white?.socketId === socket.id;
    endRoomGame(room, isWhite ? '0-1' : '1-0', `${isWhite ? 'White' : 'Black'} resigned`);
  });

  socket.on('game:draw_offer', (data: { roomId: string }) => {
    const room = rooms.get(data.roomId);
    if (!room || !room.active) return;
    socket.to(room.roomId).emit('game:draw_offer');
  });

  socket.on('game:draw_accept', (data: { roomId: string }) => {
    const room = rooms.get(data.roomId);
    if (!room || !room.active) return;
    endRoomGame(room, '1/2-1/2', 'Draw by agreement');
  });

  socket.on('game:chat', (data: { roomId: string; sender: string; text: string }) => {
    io.to(data.roomId).emit('game:chat', {
      sender: data.sender,
      text: data.text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  });

  socket.on('disconnect', () => {
    const qIdx = queue.findIndex((q) => q.socketId === socket.id);
    if (qIdx !== -1) queue.splice(qIdx, 1);

    for (const room of rooms.values()) {
      if (!room.active) continue;
      if (room.white?.socketId === socket.id) {
        endRoomGame(room, '0-1', 'White disconnected');
      } else if (room.black?.socketId === socket.id) {
        endRoomGame(room, '1-0', 'Black disconnected');
      }
    }
  });
});

// Server-side 1s clock ticker for active multiplayer games
setInterval(() => {
  for (const room of rooms.values()) {
    if (!room.active || room.whiteTime === null || room.blackTime === null) continue;
    const turn = room.chess.turn();
    if (turn === 'w') {
      room.whiteTime = Math.max(0, room.whiteTime - 1);
      if (room.whiteTime === 0) {
        endRoomGame(room, '0-1', 'White ran out of time');
        continue;
      }
    } else {
      room.blackTime = Math.max(0, room.blackTime - 1);
      if (room.blackTime === 0) {
        endRoomGame(room, '1-0', 'Black ran out of time');
        continue;
      }
    }
    io.to(room.roomId).emit('game:clock', {
      whiteTime: room.whiteTime,
      blackTime: room.blackTime,
    });
  }
}, 1000);

const PORT = Number(process.env.PORT) || 3001;
server.listen(PORT, () => {
  console.log(`Grandmaster.gg server running on http://localhost:${PORT}`);
});
