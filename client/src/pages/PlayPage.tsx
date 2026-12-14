import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Socket } from 'socket.io-client';
import {
  Bot,
  Copy,
  Flag,
  FlipVertical2,
  Globe,
  Handshake,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { BOT_PROFILES, TIME_CONTROLS } from '../data/chessData';
import { findBestBotMove } from '../engine/chessEngine';
import { stockfish } from '../engine/stockfishService';
import {
  BoardTheme,
  BotProfile,
  GameRecord,
  PieceColor,
  TimeControl,
  UserRatings,
  UserSettings,
} from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';
import { PlayerBar } from '../components/PlayerBar';
import { getCapturedAndMaterial } from '../utils/chessHelpers';
import { PeerOnlineRelay } from '../utils/onlineRelay';
import { sound } from '../utils/sound';

type PlayTab = 'bot' | 'online' | 'local';

interface PlayPageProps {
  initialTab?: string;
  settings: UserSettings;
  ratings: UserRatings;
  theme: BoardTheme;
  socket: Socket | null;
  serverConnected: boolean;
  onSaveGame: (record: GameRecord) => void;
  onReviewGame: (pgn: string) => void;
  onUpdateRating: (category: 'bullet' | 'blitz' | 'rapid', newElo: number) => void;
}

interface ChatMsg {
  sender: string;
  text: string;
  time: string;
}

export const PlayPage: React.FC<PlayPageProps> = ({
  initialTab,
  settings,
  ratings,
  theme,
  socket,
  serverConnected,
  onSaveGame,
  onReviewGame,
  onUpdateRating,
}) => {
  const [tab, setTab] = useState<PlayTab>(
    initialTab === 'online' ? 'online' : initialTab === 'local' ? 'local' : 'bot'
  );

  // Shared game state
  const [fen, setFen] = useState<string>(new Chess().fen());
  const [pgnHistory, setPgnHistory] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [orientation, setOrientation] = useState<PieceColor>('w');
  const [playerColor, setPlayerColor] = useState<PieceColor>('w');
  const [gameActive, setGameActive] = useState(false);
  const [gameResult, setGameResult] = useState<{ result: '1-0' | '0-1' | '1/2-1/2'; reason: string } | null>(null);
  const [premove, setPremove] = useState<{ from: string; to: string; promotion?: string } | null>(null);

  // Clocks
  const [selectedTc, setSelectedTc] = useState<TimeControl>(TIME_CONTROLS[3]); // 3|2 default
  const [whiteTime, setWhiteTime] = useState<number | null>(null);
  const [blackTime, setBlackTime] = useState<number | null>(null);

  // Bot state
  const [selectedBot, setSelectedBot] = useState<BotProfile>(BOT_PROFILES[1]); // Elena 800
  const [botColorChoice, setBotColorChoice] = useState<'w' | 'b' | 'random'>('w');
  const [botOdds, setBotOdds] = useState<'none' | 'queen' | 'rook' | 'knight'>('none');
  const [botThinking, setBotThinking] = useState(false);

  // Local Pass & Play
  const [autoFlipLocal, setAutoFlipLocal] = useState(false);

  // Online Multiplayer state
  const [roomId, setRoomId] = useState<string>('');
  const [joinCode, setJoinCode] = useState<string>('');
  const [isSearchingMatch, setIsSearchingMatch] = useState(false);
  const [onlineOpponent, setOnlineOpponent] = useState<{ name: string; elo: number } | null>(null);
  const [drawOfferedByOpponent, setDrawOfferedByOpponent] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [onlineError, setOnlineError] = useState<string>('');

  const chessRef = useRef(new Chess());
  const savedGameRef = useRef(false);
  const peerRelayRef = useRef<PeerOnlineRelay | null>(null);
  const useSocketOnline = Boolean(socket && serverConnected);

  const currentTurn = useMemo(() => new Chess(fen).turn(), [fen]);

  const { capturedByWhite, capturedByBlack, whiteAdvantage, blackAdvantage } = useMemo(
    () => getCapturedAndMaterial(fen),
    [fen]
  );

  // Sync tab if initialTab changes
  useEffect(() => {
    if (initialTab === 'online' || initialTab === 'bot' || initialTab === 'local') {
      setTab(initialTab);
    }
  }, [initialTab]);

  const playMoveSound = useCallback((moveObj: { captured?: string; flags: string; san: string }) => {
    if (moveObj.san.includes('#')) {
      sound.gameEnd();
    } else if (moveObj.san.includes('+')) {
      sound.check();
    } else if (moveObj.flags.includes('k') || moveObj.flags.includes('q')) {
      sound.castle();
    } else if (moveObj.flags.includes('p')) {
      sound.promote();
    } else if (moveObj.captured) {
      sound.capture();
    } else {
      sound.move();
    }
  }, []);

  const finishGame = useCallback(
    (result: '1-0' | '0-1' | '1/2-1/2', reason: string, modeOverride?: 'bot' | 'online' | 'local') => {
      setGameActive(false);
      setGameResult({ result, reason });
      setPremove(null);
      sound.gameEnd();

      if (!savedGameRef.current) {
        savedGameRef.current = true;
        const mode = modeOverride || tab;
        const whiteName =
          mode === 'bot'
            ? playerColor === 'w'
              ? settings.username
              : `${selectedBot.name} (Bot)`
            : mode === 'online'
            ? playerColor === 'w'
              ? settings.username
              : onlineOpponent?.name || 'Opponent'
            : 'Player 1 (White)';
        const blackName =
          mode === 'bot'
            ? playerColor === 'b'
              ? settings.username
              : `${selectedBot.name} (Bot)`
            : mode === 'online'
            ? playerColor === 'b'
              ? settings.username
              : onlineOpponent?.name || 'Opponent'
            : 'Player 2 (Black)';

        onSaveGame({
          id: `g-${Date.now()}`,
          white: whiteName,
          black: blackName,
          whiteElo: mode === 'bot' && playerColor === 'b' ? selectedBot.elo : ratings.blitz,
          blackElo: mode === 'bot' && playerColor === 'w' ? selectedBot.elo : ratings.blitz,
          result,
          reason,
          timeControl: selectedTc.label,
          pgn: chessRef.current.pgn(),
          date: new Date().toLocaleDateString(),
          mode,
        });
      }
    },
    [tab, playerColor, settings.username, selectedBot, onlineOpponent, ratings.blitz, selectedTc.label, onSaveGame]
  );

  // Clock ticker for Bot, Local, and P2P Online modes
  useEffect(() => {
    if (!gameActive) return;
    if (tab === 'online' && useSocketOnline) return;
    if (selectedTc.initialSeconds === 0) return;

    const timer = setInterval(() => {
      const turn = chessRef.current.turn();
      if (turn === 'w') {
        setWhiteTime((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            finishGame('0-1', 'White ran out of time');
            return 0;
          }
          if (prev === 20) sound.lowTime();
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            finishGame('1-0', 'Black ran out of time');
            return 0;
          }
          if (prev === 20) sound.lowTime();
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [gameActive, tab, selectedTc.initialSeconds, finishGame]);

  // Bot turn trigger
  useEffect(() => {
    if (!gameActive || tab !== 'bot') return;
    const turn = chessRef.current.turn();
    if (turn === playerColor) return;

    setBotThinking(true);
    let cancelled = false;
    const delay = selectedBot.elo >= 1800 ? 220 : 280;
    const timeout = setTimeout(async () => {
      const moveChoice =
        selectedBot.elo >= 1800
          ? await stockfish.findBotMoveWithStockfish(chessRef.current.fen(), selectedBot.elo, selectedBot.elo >= 2400 ? 12 : 10)
          : findBestBotMove(chessRef.current.fen(), selectedBot.depth, selectedBot.randomness);

      if (cancelled) return;
      if (moveChoice) {
        const res = chessRef.current.move({
          from: moveChoice.from,
          to: moveChoice.to,
          promotion: moveChoice.promotion || 'q',
        });
        if (res) {
          setFen(chessRef.current.fen());
          setPgnHistory(chessRef.current.history());
          setLastMove({ from: res.from, to: res.to });
          playMoveSound(res);

          if (selectedTc.incrementSeconds > 0) {
            if (res.color === 'w') setWhiteTime((t) => (t !== null ? t + selectedTc.incrementSeconds : null));
            else setBlackTime((t) => (t !== null ? t + selectedTc.incrementSeconds : null));
          }

          if (chessRef.current.isGameOver()) {
            if (chessRef.current.isCheckmate()) {
              finishGame(res.color === 'w' ? '1-0' : '0-1', 'Checkmate');
            } else {
              finishGame('1/2-1/2', chessRef.current.isStalemate() ? 'Stalemate' : 'Draw');
            }
          }
        }
      }
      setBotThinking(false);
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [fen, gameActive, tab, playerColor, selectedBot, selectedTc.incrementSeconds, playMoveSound, finishGame]);

  // Execute premove automatically when turn returns to player
  useEffect(() => {
    if (!gameActive || !premove) return;
    if (tab === 'local') return;
    const turn = new Chess(fen).turn();
    if (turn !== playerColor) return;

    const pm = premove;
    setPremove(null);
    handlePlayerMove(pm.from, pm.to, pm.promotion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, gameActive, premove, playerColor, tab]);

  // PeerJS WebRTC Online Relay (works on static hosts like Netlify Drop)
  useEffect(() => {
    const relay = new PeerOnlineRelay();
    peerRelayRef.current = relay;
    relay.setCallbacks({
      onStatusChange: () => setOnlineError(''),
      onRoomCreated: (code) => {
        setRoomId(code);
        setOnlineError('');
      },
      onGameStart: (data) => {
        chessRef.current = new Chess(data.fen);
        savedGameRef.current = false;
        setRoomId(data.roomId);
        setPlayerColor(data.color);
        setOrientation(data.color);
        setOnlineOpponent(data.opponent);
        setFen(data.fen);
        setPgnHistory([]);
        setLastMove(null);
        setGameResult(null);
        setDrawOfferedByOpponent(false);
        setChatMessages([]);
        setWhiteTime(data.whiteTime);
        setBlackTime(data.blackTime);
        setIsSearchingMatch(false);
        setOnlineError('');
        setGameActive(true);
        sound.gameStart();
      },
      onMove: (data) => {
        chessRef.current = new Chess(data.fen);
        setFen(data.fen);
        setPgnHistory(data.history);
        setLastMove({ from: data.from, to: data.to });
        setWhiteTime(data.whiteTime);
        setBlackTime(data.blackTime);
        playMoveSound(data);
      },
      onGameOver: (data) => {
        finishGame(data.result, data.reason, 'online');
      },
      onDrawOffer: () => {
        setDrawOfferedByOpponent(true);
      },
      onChat: (msg) => {
        setChatMessages((prev) => [...prev, msg]);
      },
      onError: (msg) => {
        setOnlineError(msg);
        setIsSearchingMatch(false);
      },
    });
    return () => {
      relay.destroy();
    };
  }, [finishGame, playMoveSound]);

  // Socket.io event listeners for online multiplayer
  useEffect(() => {
    if (!socket) return;

    const onGameStart = (data: {
      roomId: string;
      color: PieceColor;
      opponent: { name: string; elo: number };
      fen: string;
      whiteTime: number | null;
      blackTime: number | null;
    }) => {
      chessRef.current = new Chess(data.fen);
      savedGameRef.current = false;
      setRoomId(data.roomId);
      setPlayerColor(data.color);
      setOrientation(data.color);
      setOnlineOpponent(data.opponent);
      setFen(data.fen);
      setPgnHistory([]);
      setLastMove(null);
      setGameResult(null);
      setDrawOfferedByOpponent(false);
      setChatMessages([]);
      setWhiteTime(data.whiteTime);
      setBlackTime(data.blackTime);
      setIsSearchingMatch(false);
      setGameActive(true);
      sound.gameStart();
    };

    const onMoveMade = (data: {
      fen: string;
      from: string;
      to: string;
      san: string;
      captured?: string;
      flags: string;
      history: string[];
      whiteTime: number | null;
      blackTime: number | null;
    }) => {
      chessRef.current = new Chess(data.fen);
      setFen(data.fen);
      setPgnHistory(data.history);
      setLastMove({ from: data.from, to: data.to });
      setWhiteTime(data.whiteTime);
      setBlackTime(data.blackTime);
      playMoveSound(data);
    };

    const onClockUpdate = (data: { whiteTime: number | null; blackTime: number | null }) => {
      setWhiteTime(data.whiteTime);
      setBlackTime(data.blackTime);
    };

    const onGameOver = (data: { result: '1-0' | '0-1' | '1/2-1/2'; reason: string; newElo?: number }) => {
      finishGame(data.result, data.reason, 'online');
      if (data.newElo) {
        onUpdateRating('blitz', data.newElo);
      }
    };

    const onDrawOffer = () => {
      setDrawOfferedByOpponent(true);
    };

    const onChat = (msg: ChatMsg) => {
      setChatMessages((prev) => [...prev, msg]);
    };

    const onRoomCreated = (data: { roomId: string }) => {
      setRoomId(data.roomId);
    };

    socket.on('game:start', onGameStart);
    socket.on('game:move', onMoveMade);
    socket.on('game:clock', onClockUpdate);
    socket.on('game:over', onGameOver);
    socket.on('game:draw_offer', onDrawOffer);
    socket.on('game:chat', onChat);
    socket.on('room:created', onRoomCreated);

    return () => {
      socket.off('game:start', onGameStart);
      socket.off('game:move', onMoveMade);
      socket.off('game:clock', onClockUpdate);
      socket.off('game:over', onGameOver);
      socket.off('game:draw_offer', onDrawOffer);
      socket.off('game:chat', onChat);
      socket.off('room:created', onRoomCreated);
    };
  }, [socket, playMoveSound, finishGame, onUpdateRating]);

  const startBotGame = () => {
    const c: PieceColor =
      botColorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : botColorChoice;
    const startChess = new Chess();
    if (botOdds !== 'none') {
      const botCol = c === 'w' ? 'b' : 'w';
      const sq =
        botOdds === 'queen'
          ? botCol === 'w'
            ? 'd1'
            : 'd8'
          : botOdds === 'rook'
          ? botCol === 'w'
            ? 'a1'
            : 'a8'
          : botCol === 'w'
          ? 'b1'
          : 'b8';
      startChess.remove(sq as never);
    }
    chessRef.current = startChess;
    savedGameRef.current = false;
    setPlayerColor(c);
    setOrientation(c);
    setFen(chessRef.current.fen());
    setPgnHistory([]);
    setLastMove(null);
    setGameResult(null);
    setPremove(null);
    setWhiteTime(selectedTc.initialSeconds > 0 ? selectedTc.initialSeconds : null);
    setBlackTime(selectedTc.initialSeconds > 0 ? selectedTc.initialSeconds : null);
    setGameActive(true);
    sound.gameStart();
  };

  const startLocalGame = () => {
    chessRef.current = new Chess();
    savedGameRef.current = false;
    setPlayerColor('w');
    setOrientation('w');
    setFen(chessRef.current.fen());
    setPgnHistory([]);
    setLastMove(null);
    setGameResult(null);
    setPremove(null);
    setWhiteTime(selectedTc.initialSeconds > 0 ? selectedTc.initialSeconds : null);
    setBlackTime(selectedTc.initialSeconds > 0 ? selectedTc.initialSeconds : null);
    setGameActive(true);
    sound.gameStart();
  };

  const handlePlayerMove = (from: string, to: string, promotion?: string): boolean => {
    if (!gameActive) return false;

    if (tab === 'online') {
      if (useSocketOnline && socket && roomId) {
        const temp = new Chess(fen);
        try {
          const testMove = temp.move({ from, to, promotion: promotion || 'q' });
          if (!testMove) return false;
        } catch {
          return false;
        }
        socket.emit('game:move', { roomId, from, to, promotion: promotion || 'q' });
        return true;
      }
      if (peerRelayRef.current) {
        return peerRelayRef.current.sendMove(from, to, promotion || 'q', whiteTime, blackTime);
      }
      return false;
    }

    try {
      const res = chessRef.current.move({ from, to, promotion: promotion || 'q' });
      if (!res) return false;

      setFen(chessRef.current.fen());
      setPgnHistory(chessRef.current.history());
      setLastMove({ from: res.from, to: res.to });
      playMoveSound(res);

      if (selectedTc.incrementSeconds > 0) {
        if (res.color === 'w') setWhiteTime((t) => (t !== null ? t + selectedTc.incrementSeconds : null));
        else setBlackTime((t) => (t !== null ? t + selectedTc.incrementSeconds : null));
      }

      if (tab === 'local' && autoFlipLocal && !chessRef.current.isGameOver()) {
        setOrientation(chessRef.current.turn());
      }

      if (chessRef.current.isGameOver()) {
        if (chessRef.current.isCheckmate()) {
          finishGame(res.color === 'w' ? '1-0' : '0-1', 'Checkmate');
        } else {
          finishGame('1/2-1/2', chessRef.current.isStalemate() ? 'Stalemate' : 'Draw');
        }
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleTakeback = () => {
    if (tab === 'online' || !gameActive || botThinking) return;
    if (tab === 'bot') {
      chessRef.current.undo();
      chessRef.current.undo();
    } else {
      chessRef.current.undo();
    }
    setFen(chessRef.current.fen());
    setPgnHistory(chessRef.current.history());
    setLastMove(null);
  };

  const handleResign = () => {
    if (!gameActive) return;
    if (tab === 'online') {
      if (useSocketOnline && socket && roomId) {
        socket.emit('game:resign', { roomId });
      } else {
        peerRelayRef.current?.resign();
      }
      return;
    }
    const loser = tab === 'local' ? currentTurn : playerColor;
    finishGame(loser === 'w' ? '0-1' : '1-0', `${loser === 'w' ? 'White' : 'Black'} resigned`);
  };

  const topPlayerIsWhite = orientation === 'b';
  const bottomPlayerIsWhite = orientation === 'w';

  const getPlayerInfo = (isWhite: boolean) => {
    if (tab === 'bot') {
      const isHuman = (isWhite && playerColor === 'w') || (!isWhite && playerColor === 'b');
      return isHuman
        ? { name: settings.username, elo: ratings.blitz, avatar: '😎', title: undefined }
        : { name: selectedBot.name, elo: selectedBot.elo, avatar: selectedBot.avatar, title: selectedBot.title || 'BOT' };
    }
    if (tab === 'online') {
      const isHuman = (isWhite && playerColor === 'w') || (!isWhite && playerColor === 'b');
      return isHuman
        ? { name: settings.username, elo: ratings.blitz, avatar: '😎', title: undefined }
        : {
            name: onlineOpponent?.name || 'Waiting...',
            elo: onlineOpponent?.elo || 800,
            avatar: '🌐',
            title: undefined,
          };
    }
    return isWhite
      ? { name: 'Player 1 (White)', elo: undefined, avatar: '♔', title: undefined }
      : { name: 'Player 2 (Black)', elo: undefined, avatar: '♚', title: undefined };
  };

  const topInfo = getPlayerInfo(topPlayerIsWhite);
  const bottomInfo = getPlayerInfo(bottomPlayerIsWhite);

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    if (useSocketOnline && socket && roomId) {
      socket.emit('game:chat', { roomId, sender: settings.username, text: chatInput.trim() });
    } else {
      peerRelayRef.current?.sendChat(settings.username, chatInput.trim());
    }
    setChatInput('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Mode Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'bot' as PlayTab, label: 'Play vs. Bots', icon: <Bot size={16} /> },
          { id: 'online' as PlayTab, label: 'Play Online', icon: <Globe size={16} /> },
          { id: 'local' as PlayTab, label: 'Pass & Play', icon: <Users size={16} /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={tab === t.id ? 'btn-emerald' : 'btn-secondary'}
            style={{ padding: '8px 16px', fontSize: '14px' }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Main Play Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 560px) minmax(300px, 1fr)',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left: Board Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', maxWidth: '560px' }}>
          <PlayerBar
            name={topInfo.name}
            elo={topInfo.elo}
            title={topInfo.title}
            avatar={topInfo.avatar}
            color={topPlayerIsWhite ? 'w' : 'b'}
            isTurn={gameActive && currentTurn === (topPlayerIsWhite ? 'w' : 'b')}
            timeSeconds={topPlayerIsWhite ? whiteTime : blackTime}
            capturedPieces={topPlayerIsWhite ? capturedByWhite : capturedByBlack}
            materialAdvantage={topPlayerIsWhite ? whiteAdvantage : blackAdvantage}
          />

          <div style={{ position: 'relative' }}>
            <ChessBoard
              fen={fen}
              orientation={orientation}
              theme={theme}
              interactive={gameActive}
              playerColor={tab === 'local' ? 'both' : playerColor}
              showCoordinates={settings.showCoordinates}
              showLegalMoves={settings.showLegalMoves}
              autoQueen={settings.autoQueen}
              lastMove={lastMove}
              premove={premove}
              onMove={handlePlayerMove}
              onPremove={tab !== 'local' ? setPremove : undefined}
            />

            {/* Game Over Overlay */}
            {gameResult && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(18, 16, 14, 0.78)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 15,
                  borderRadius: '4px',
                }}
              >
                <div
                  className="panel-card"
                  style={{
                    padding: '24px 28px',
                    textAlign: 'center',
                    maxWidth: '320px',
                    width: '90%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ fontSize: '26px', fontWeight: 800, color: '#fff' }}>
                    {gameResult.result === '1-0'
                      ? 'White Wins!'
                      : gameResult.result === '0-1'
                      ? 'Black Wins!'
                      : 'Draw'}
                  </div>
                  <div style={{ fontSize: '14px', color: '#b0ada8' }}>{gameResult.reason}</div>
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '6px' }}>
                    <button
                      className="btn-emerald"
                      onClick={() => onReviewGame(chessRef.current.pgn())}
                    >
                      <Sparkles size={16} /> Match Analysis
                    </button>
                    {tab !== 'online' && (
                      <button
                        className="btn-secondary"
                        onClick={tab === 'bot' ? startBotGame : startLocalGame}
                      >
                        Rematch
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <PlayerBar
            name={bottomInfo.name}
            elo={bottomInfo.elo}
            title={bottomInfo.title}
            avatar={bottomInfo.avatar}
            color={bottomPlayerIsWhite ? 'w' : 'b'}
            isTurn={gameActive && currentTurn === (bottomPlayerIsWhite ? 'w' : 'b')}
            timeSeconds={bottomPlayerIsWhite ? whiteTime : blackTime}
            capturedPieces={bottomPlayerIsWhite ? capturedByWhite : capturedByBlack}
            materialAdvantage={bottomPlayerIsWhite ? whiteAdvantage : blackAdvantage}
          />
        </div>

        {/* Right: Setup / Controls / Moves / Chat */}
        <div className="panel-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* BOT SETUP */}
          {tab === 'bot' && (
            <>
              <div>
                <h3 style={{ margin: '0 0 10px', fontSize: '16px', fontWeight: 700 }}>Choose Bot Opponent</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {BOT_PROFILES.map((bot) => {
                    const active = selectedBot.id === bot.id;
                    return (
                      <button
                        key={bot.id}
                        onClick={() => setSelectedBot(bot)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px 12px',
                          borderRadius: '8px',
                          background: active ? 'rgba(129, 182, 76, 0.16)' : '#24221f',
                          border: active ? '1px solid #81b64c' : '1px solid transparent',
                          color: '#f0f0f0',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ fontSize: '24px' }}>{bot.avatar}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 700, fontSize: '14px' }}>{bot.name}</span>
                            <span style={{ fontSize: '12px', color: '#81b64c', fontWeight: 700 }}>{bot.elo}</span>
                          </div>
                          <div style={{ fontSize: '12px', color: '#9c9892' }}>{bot.tagline}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '13px', color: '#b0ada8', fontWeight: 600 }}>Play as:</span>
                {(['w', 'random', 'b'] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => setBotColorChoice(c)}
                    className={botColorChoice === c ? 'btn-emerald' : 'btn-secondary'}
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    {c === 'w' ? 'White' : c === 'b' ? 'Black' : 'Random'}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {TIME_CONTROLS.slice(0, 9).map((tc) => (
                  <button
                    key={tc.id}
                    onClick={() => setSelectedTc(tc)}
                    className={selectedTc.id === tc.id ? 'btn-emerald' : 'btn-secondary'}
                    style={{ padding: '5px 10px', fontSize: '12px' }}
                  >
                    {tc.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '13px', color: '#b0ada8', fontWeight: 600 }}>Bot Odds:</span>
                {(['none', 'knight', 'rook', 'queen'] as const).map((o) => (
                  <button
                    key={o}
                    onClick={() => setBotOdds(o)}
                    className={botOdds === o ? 'btn-emerald' : 'btn-secondary'}
                    style={{ padding: '5px 10px', fontSize: '12px', textTransform: 'capitalize' }}
                  >
                    {o === 'none' ? 'Standard' : `No ${o}`}
                  </button>
                ))}
              </div>

              <button className="btn-emerald" style={{ width: '100%', padding: '12px' }} onClick={startBotGame}>
                {gameActive ? 'Restart vs ' + selectedBot.name : 'Play vs ' + selectedBot.name}
              </button>
              {botThinking && (
                <div style={{ fontSize: '12px', color: '#a3d160', textAlign: 'center' }}>
                  {selectedBot.name} is thinking...
                </div>
              )}
            </>
          )}

          {/* ONLINE MULTIPLAYER SETUP */}
          {tab === 'online' && (
            <>
              {!gameActive ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ fontSize: '12px', color: '#81b64c', fontWeight: 700 }}>
                    {useSocketOnline ? 'Connected to Multiplayer Server' : 'Live Peer-to-Peer Online Mode Active'}
                  </div>
                  {onlineError && (
                    <div style={{ padding: '8px 10px', background: 'rgba(224,79,79,0.16)', borderRadius: '6px', fontSize: '12px', color: '#f07878' }}>
                      {onlineError}
                    </div>
                  )}
                  <div style={{ fontSize: '14px', fontWeight: 700 }}>Time Control</div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {TIME_CONTROLS.filter((t) => t.initialSeconds > 0).map((tc) => (
                      <button
                        key={tc.id}
                        onClick={() => setSelectedTc(tc)}
                        className={selectedTc.id === tc.id ? 'btn-emerald' : 'btn-secondary'}
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                      >
                        {tc.label}
                      </button>
                    ))}
                  </div>

                  <button
                    className="btn-emerald"
                    style={{ width: '100%', padding: '12px' }}
                    onClick={() => {
                      setOnlineError('');
                      if (isSearchingMatch) {
                        if (useSocketOnline) socket?.emit('queue:leave');
                        else peerRelayRef.current?.destroy();
                        setIsSearchingMatch(false);
                      } else {
                        if (useSocketOnline && socket) {
                          socket.emit('queue:join', {
                            username: settings.username,
                            elo: ratings.blitz,
                            initialSeconds: selectedTc.initialSeconds,
                            incrementSeconds: selectedTc.incrementSeconds,
                          });
                        } else {
                          peerRelayRef.current?.joinMatchmaking(
                            settings.username,
                            ratings.blitz,
                            selectedTc.initialSeconds,
                            selectedTc.incrementSeconds
                          );
                        }
                        setIsSearchingMatch(true);
                      }
                    }}
                  >
                    {isSearchingMatch ? 'Searching Opponent... (Click to Cancel)' : `Find Online Match (${selectedTc.label})`}
                  </button>

                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '12px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>Play a Friend</div>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                      <button
                        className="btn-secondary"
                        style={{ flex: 1 }}
                        onClick={() => {
                          setOnlineError('');
                          if (useSocketOnline && socket) {
                            socket.emit('room:create', {
                              username: settings.username,
                              elo: ratings.blitz,
                              initialSeconds: selectedTc.initialSeconds,
                              incrementSeconds: selectedTc.incrementSeconds,
                            });
                          } else {
                            peerRelayRef.current?.createRoom(
                              settings.username,
                              ratings.blitz,
                              selectedTc.initialSeconds,
                              selectedTc.incrementSeconds
                            );
                          }
                        }}
                      >
                        Create Private Room
                      </button>
                    </div>
                    {roomId && !gameActive && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: '#1c1a17',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          marginBottom: '8px',
                        }}
                      >
                        <span className="font-mono-chess" style={{ fontWeight: 700, color: '#81b64c' }}>
                          Room Code: {roomId}
                        </span>
                        <button
                          className="btn-secondary"
                          style={{ padding: '4px 8px', fontSize: '12px' }}
                          onClick={() => navigator.clipboard?.writeText(roomId)}
                        >
                          <Copy size={13} /> Copy
                        </button>
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="Enter Room Code"
                        style={{
                          flex: 1,
                          background: '#1c1a17',
                          border: '1px solid rgba(255,255,255,0.14)',
                          borderRadius: '6px',
                          padding: '8px 10px',
                          color: '#fff',
                          fontSize: '13px',
                        }}
                      />
                      <button
                        className="btn-secondary"
                        onClick={() => {
                          if (!joinCode.trim()) return;
                          setOnlineError('');
                          if (useSocketOnline && socket) {
                            socket.emit('room:join', {
                              roomId: joinCode.trim(),
                              username: settings.username,
                              elo: ratings.blitz,
                            });
                          } else {
                            peerRelayRef.current?.joinRoom(
                              joinCode.trim(),
                              settings.username,
                              ratings.blitz
                            );
                          }
                        }}
                      >
                        Join
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '13px', color: '#81b64c', fontWeight: 600 }}>
                  Live Room: <span className="font-mono-chess">{roomId}</span>
                </div>
              )}

              {drawOfferedByOpponent && (
                <div
                  style={{
                    background: '#24221f',
                    border: '1px solid #e6912c',
                    padding: '10px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '13px' }}>Opponent offered a draw</span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      className="btn-emerald"
                      style={{ padding: '4px 10px', fontSize: '12px' }}
                      onClick={() => {
                        if (useSocketOnline) socket?.emit('game:draw_accept', { roomId });
                        else peerRelayRef.current?.acceptDraw();
                        setDrawOfferedByOpponent(false);
                      }}
                    >
                      Accept
                    </button>
                    <button
                      className="btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '12px' }}
                      onClick={() => setDrawOfferedByOpponent(false)}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* LOCAL PASS & PLAY */}
          {tab === 'local' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={autoFlipLocal}
                  onChange={(e) => setAutoFlipLocal(e.target.checked)}
                />
                Auto-flip board on each turn
              </label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {TIME_CONTROLS.map((tc) => (
                  <button
                    key={tc.id}
                    onClick={() => setSelectedTc(tc)}
                    className={selectedTc.id === tc.id ? 'btn-emerald' : 'btn-secondary'}
                    style={{ padding: '5px 10px', fontSize: '12px' }}
                  >
                    {tc.label}
                  </button>
                ))}
              </div>
              <button className="btn-emerald" onClick={startLocalGame}>
                {gameActive ? 'Restart Local Match' : 'Start Pass & Play'}
              </button>
            </div>
          )}

          {/* In-Game Action Toolbar */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              className="btn-secondary"
              style={{ flex: 1, fontSize: '12px' }}
              onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
            >
              <FlipVertical2 size={15} /> Flip
            </button>
            {tab !== 'online' && (
              <button
                className="btn-secondary"
                style={{ flex: 1, fontSize: '12px' }}
                disabled={!gameActive || pgnHistory.length === 0}
                onClick={handleTakeback}
              >
                <RotateCcw size={15} /> Undo
              </button>
            )}
            {tab === 'online' && gameActive && (
              <button
                className="btn-secondary"
                style={{ flex: 1, fontSize: '12px' }}
                onClick={() => {
                  if (useSocketOnline) socket?.emit('game:draw_offer', { roomId });
                  else peerRelayRef.current?.offerDraw();
                }}
              >
                <Handshake size={15} /> Draw
              </button>
            )}
            <button
              className="btn-secondary"
              style={{ flex: 1, fontSize: '12px', color: '#f07878' }}
              disabled={!gameActive}
              onClick={handleResign}
            >
              <Flag size={15} /> Resign
            </button>
          </div>

          {/* Move List */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#9c9892', marginBottom: '6px', textTransform: 'uppercase' }}>
              Moves
            </div>
            <div
              className="font-mono-chess"
              style={{
                background: '#1c1a17',
                borderRadius: '8px',
                padding: '10px',
                maxHeight: '190px',
                overflowY: 'auto',
                display: 'grid',
                gridTemplateColumns: '36px 1fr 1fr',
                gap: '4px 8px',
                fontSize: '13px',
              }}
            >
              {pgnHistory.length === 0 ? (
                <span style={{ gridColumn: '1 / -1', color: '#7d7a75' }}>No moves yet</span>
              ) : (
                Array.from({ length: Math.ceil(pgnHistory.length / 2) }).map((_, i) => (
                  <React.Fragment key={i}>
                    <span style={{ color: '#7d7a75' }}>{i + 1}.</span>
                    <span style={{ color: '#f0f0f0' }}>{pgnHistory[i * 2] || ''}</span>
                    <span style={{ color: '#d0cdc7' }}>{pgnHistory[i * 2 + 1] || ''}</span>
                  </React.Fragment>
                ))
              )}
            </div>
          </div>

          {/* Live Chat for Online */}
          {tab === 'online' && gameActive && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#9c9892' }}>
                <MessageSquare size={14} /> LIVE CHAT
              </div>
              <div
                style={{
                  background: '#1c1a17',
                  borderRadius: '8px',
                  padding: '8px',
                  height: '110px',
                  overflowY: 'auto',
                  fontSize: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                {chatMessages.map((m, idx) => (
                  <div key={idx}>
                    <strong style={{ color: '#81b64c' }}>{m.sender}:</strong> {m.text}
                  </div>
                ))}
              </div>
              <form onSubmit={sendChat} style={{ display: 'flex', gap: '6px' }}>
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Say good luck..."
                  style={{
                    flex: 1,
                    background: '#1c1a17',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    padding: '6px 10px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <button type="submit" className="btn-secondary" style={{ padding: '6px 10px' }}>
                  <Send size={14} />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
