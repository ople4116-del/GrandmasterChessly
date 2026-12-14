import { Chess } from 'chess.js';
import { EngineLine, EvalResult } from '../types/chess';
import { evaluatePosition, findBestBotMove, staticEvalWhite } from './chessEngine';

interface PendingSearch {
  fen: string;
  multiPv: number;
  linesMap: Map<number, { cp: number; mate?: number; pvUci: string[] }>;
  resolve: (res: EvalResult) => void;
  timeoutId: number;
}

class StockfishService {
  private worker: Worker | null = null;
  private ready = false;
  private initFailed = false;
  private readyWaiters: Array<() => void> = [];
  private currentSearch: PendingSearch | null = null;
  private cache = new Map<string, EvalResult>();

  private ensureWorker(): Promise<boolean> {
    if (this.initFailed) return Promise.resolve(false);
    if (this.worker && this.ready) return Promise.resolve(true);

    return new Promise((resolve) => {
      if (!this.worker && typeof Worker !== 'undefined') {
        try {
          this.worker = new Worker('/stockfish/stockfish-19-lite-single.js');
          this.worker.onmessage = (e: MessageEvent) => this.handleMessage(String(e.data));
          this.worker.onerror = () => {
            this.initFailed = true;
            this.ready = false;
            this.flushWaiters();
          };
          this.worker.postMessage('uci');
        } catch {
          this.initFailed = true;
          resolve(false);
          return;
        }
      }

      if (this.initFailed) {
        resolve(false);
        return;
      }

      const timer = window.setTimeout(() => {
        if (!this.ready) {
          this.initFailed = true;
          resolve(false);
        }
      }, 4000);

      this.readyWaiters.push(() => {
        window.clearTimeout(timer);
        resolve(!this.initFailed);
      });
    });
  }

  private flushWaiters() {
    const waiters = [...this.readyWaiters];
    this.readyWaiters = [];
    waiters.forEach((fn) => fn());
  }

  private handleMessage(line: string) {
    if (line === 'uciok') {
      this.worker?.postMessage('setoption name MultiPV value 3');
      this.worker?.postMessage('isready');
      return;
    }
    if (line === 'readyok') {
      this.ready = true;
      this.flushWaiters();
      return;
    }

    const search = this.currentSearch;
    if (!search) return;

    if (line.startsWith('info ') && line.includes(' pv ')) {
      const mpvMatch = line.match(/\bmultipv (\d+)/);
      const mpv = mpvMatch ? Number(mpvMatch[1]) : 1;

      const cpMatch = line.match(/\bscore cp (-?\d+)/);
      const mateMatch = line.match(/\bscore mate (-?\d+)/);
      const pvMatch = line.match(/\bpv (.+)$/);
      if (!pvMatch) return;

      const pvUci = pvMatch[1].trim().split(/\s+/).slice(0, 6);
      const rawCp = cpMatch ? Number(cpMatch[1]) : 0;
      const rawMate = mateMatch ? Number(mateMatch[1]) : undefined;

      search.linesMap.set(mpv, { cp: rawCp, mate: rawMate, pvUci });
      return;
    }

    if (line.startsWith('bestmove ')) {
      window.clearTimeout(search.timeoutId);
      this.currentSearch = null;
      const result = this.buildEvalResult(search.fen, search.linesMap);
      if (this.cache.size > 500) this.cache.clear();
      this.cache.set(`${search.fen}|${search.multiPv}`, result);
      search.resolve(result);
    }
  }

  private buildEvalResult(
    fen: string,
    linesMap: Map<number, { cp: number; mate?: number; pvUci: string[] }>
  ): EvalResult {
    const chess = new Chess(fen);
    const isBlackTurn = chess.turn() === 'b';
    const sign = isBlackTurn ? -1 : 1;

    const sortedKeys = Array.from(linesMap.keys()).sort((a, b) => a - b);
    const lines: EngineLine[] = [];

    for (const k of sortedKeys) {
      const entry = linesMap.get(k);
      if (!entry || entry.pvUci.length === 0) continue;

      // Convert UCI PV to SAN
      const temp = new Chess(fen);
      const sanMoves: string[] = [];
      for (const uci of entry.pvUci) {
        if (uci.length < 4) break;
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        const promotion = uci.length > 4 ? uci[4] : undefined;
        try {
          const m = temp.move({ from, to, promotion });
          if (!m) break;
          sanMoves.push(m.san);
        } catch {
          break;
        }
      }
      if (sanMoves.length === 0) continue;

      const evalCp = entry.mate !== undefined ? (entry.mate > 0 ? 99000 : -99000) * sign : entry.cp * sign;
      const mateIn = entry.mate !== undefined ? entry.mate * sign : undefined;

      lines.push({
        moves: sanMoves,
        firstMoveUci: entry.pvUci[0],
        evalCp,
        mateIn,
      });
    }

    if (lines.length === 0) {
      return evaluatePosition(fen, 2);
    }

    const top = lines[0];
    const uci = top.firstMoveUci;
    return {
      evalCp: top.evalCp,
      mateIn: top.mateIn,
      bestMove: {
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        san: top.moves[0],
      },
      lines,
    };
  }

  async analyzePosition(fen: string, depth = 12, multiPv = 3): Promise<EvalResult> {
    const chess = new Chess(fen);
    if (chess.isGameOver()) {
      const score = staticEvalWhite(chess);
      return {
        evalCp: score,
        mateIn: Math.abs(score) > 50000 ? 0 : undefined,
        lines: [],
      };
    }

    const cacheKey = `${fen}|${multiPv}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const ok = await this.ensureWorker();
    if (!ok || !this.worker) {
      return evaluatePosition(fen, 2);
    }

    // Cancel any in-flight search
    if (this.currentSearch) {
      window.clearTimeout(this.currentSearch.timeoutId);
      const prev = this.currentSearch;
      this.currentSearch = null;
      prev.resolve(this.buildEvalResult(prev.fen, prev.linesMap));
      this.worker.postMessage('stop');
    }

    return new Promise((resolve) => {
      const timeoutId = window.setTimeout(() => {
        if (this.currentSearch?.fen === fen) {
          const s = this.currentSearch;
          this.currentSearch = null;
          this.worker?.postMessage('stop');
          resolve(this.buildEvalResult(s.fen, s.linesMap));
        }
      }, 3500);

      this.currentSearch = {
        fen,
        multiPv,
        linesMap: new Map(),
        resolve,
        timeoutId,
      };

      this.worker!.postMessage(`setoption name UCI_LimitStrength value false`);
      this.worker!.postMessage(`setoption name MultiPV value ${multiPv}`);
      this.worker!.postMessage(`position fen ${fen}`);
      this.worker!.postMessage(`go depth ${depth}`);
    });
  }

  async findBotMoveWithStockfish(
    fen: string,
    targetElo: number,
    depth = 12
  ): Promise<{ from: string; to: string; promotion?: string; san: string } | null> {
    const chess = new Chess(fen);
    if (chess.isGameOver()) return null;

    const ok = await this.ensureWorker();
    if (!ok || !this.worker) {
      return findBestBotMove(fen, 3, 0);
    }

    if (this.currentSearch) {
      window.clearTimeout(this.currentSearch.timeoutId);
      const prev = this.currentSearch;
      this.currentSearch = null;
      prev.resolve(this.buildEvalResult(prev.fen, prev.linesMap));
      this.worker.postMessage('stop');
    }

    const clampedElo = Math.max(1320, Math.min(2850, targetElo));

    const res = await new Promise<EvalResult>((resolve) => {
      const timeoutId = window.setTimeout(() => {
        if (this.currentSearch?.fen === fen) {
          const s = this.currentSearch;
          this.currentSearch = null;
          this.worker?.postMessage('stop');
          resolve(this.buildEvalResult(s.fen, s.linesMap));
        }
      }, 2500);

      this.currentSearch = {
        fen,
        multiPv: 1,
        linesMap: new Map(),
        resolve,
        timeoutId,
      };

      this.worker!.postMessage(`setoption name UCI_LimitStrength value true`);
      this.worker!.postMessage(`setoption name UCI_Elo value ${clampedElo}`);
      this.worker!.postMessage(`setoption name MultiPV value 1`);
      this.worker!.postMessage(`position fen ${fen}`);
      this.worker!.postMessage(`go depth ${depth}`);
    });

    if (res.bestMove) {
      const m = chess.move({ from: res.bestMove.from, to: res.bestMove.to, promotion: 'q' });
      if (m) {
        return { from: m.from, to: m.to, promotion: m.promotion, san: m.san };
      }
    }
    return findBestBotMove(fen, 3, 0);
  }

  isUsingWasm(): boolean {
    return this.ready && !this.initFailed;
  }
}

export const stockfish = new StockfishService();
