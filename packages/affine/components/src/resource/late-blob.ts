import type { BlobEngine } from '@labre/sync';

/**
 * How long a file that is named but not stored is said to be loading: six asks
 * over 90 seconds. A host answers `set` before its upload ends, so the id
 * reaches the other people on the page before the bytes do.
 */
const RETRY_DELAYS_MS = [2_000, 4_000, 8_000, 16_000, 30_000, 30_000];

/**
 * Then the file is said to be lost, and still asked for: its author may be
 * offline and send it minutes later. One minute, two, four, then every five.
 */
const SLOW_RETRY_MS = 60_000;
const SLOWEST_RETRY_MS = 5 * 60_000;

/**
 * The timer stops there, after about an hour: a tab left open on a page of lost
 * pictures would ask for them for days. The network coming back still asks, and
 * a block shown again starts another hour.
 */
const LAST_TRY = 19;

function delayBefore(tries: number) {
  return (
    RETRY_DELAYS_MS[tries] ??
    Math.min(
      SLOW_RETRY_MS * 2 ** (tries - RETRY_DELAYS_MS.length),
      SLOWEST_RETRY_MS
    )
  );
}

/** `lost` may be followed by one of the others, which end the wait. */
export type LateBlobAnswer =
  | { kind: 'found'; blob: Blob }
  | { kind: 'lost' }
  | { kind: 'failed' };

type Listener = (answer: LateBlobAnswer) => void;

type Wait = {
  listeners: Set<Listener>;
  /** Stops the timer and the listening. */
  stop: () => void;
};

/** The waits of one engine, one per file however many blocks show it. */
type EngineWaits = {
  waits: Map<string, Wait>;
  /**
   * Files already said to be lost. A block scrolled out and back in says so
   * at once, and joins or resumes the slow round.
   */
  lost: Set<string>;
};

const byEngine = new WeakMap<BlobEngine, EngineWaits>();

function waitsOf(engine: BlobEngine): EngineWaits {
  let waits = byEngine.get(engine);
  if (!waits) {
    waits = { waits: new Map(), lost: new Set() };
    byEngine.set(engine, waits);
  }
  return waits;
}

function endWait(engine: BlobEngine, blobId: string, answer: LateBlobAnswer) {
  const { waits, lost } = waitsOf(engine);
  if (answer.kind === 'found') lost.delete(blobId);

  const wait = waits.get(blobId);
  if (!wait) return;
  waits.delete(blobId);
  wait.stop();
  wait.listeners.forEach(listener => listener(answer));
}

function startWait(engine: BlobEngine, blobId: string): Wait {
  const { waits, lost } = waitsOf(engine);
  const listeners = new Set<Listener>();
  let tries = lost.has(blobId) ? RETRY_DELAYS_MS.length : 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let asking = false;

  const ask = async () => {
    if (asking) return;
    asking = true;
    clearTimeout(timer);
    try {
      const blob = await engine.get(blobId);
      // Answered by a reload, or left by its last block, meanwhile.
      if (waits.get(blobId) !== wait) return;
      if (blob) {
        endWait(engine, blobId, { kind: 'found', blob });
        return;
      }
      tries++;
      if (tries === RETRY_DELAYS_MS.length) {
        lost.add(blobId);
        listeners.forEach(listener => listener({ kind: 'lost' }));
      }
      if (tries < LAST_TRY) schedule();
    } catch (err) {
      console.error(err);
      if (waits.get(blobId) === wait) {
        endWait(engine, blobId, { kind: 'failed' });
      }
    } finally {
      asking = false;
    }
  };
  // `ask` settles on its own: nothing in it is left to reject.
  const askNow = () => void ask();
  const schedule = () => {
    timer = setTimeout(askNow, delayBefore(tries));
  };

  // The network is back: no need to wait for the next turn.
  window.addEventListener('online', askNow);
  const wait: Wait = {
    listeners,
    stop: () => {
      clearTimeout(timer);
      window.removeEventListener('online', askNow);
    },
  };
  waits.set(blobId, wait);
  schedule();
  return wait;
}

/** Tells the blocks that wait for this file that one of them got it. */
export function blobFound(engine: BlobEngine, blobId: string, blob: Blob) {
  endWait(engine, blobId, { kind: 'found', blob });
}

/** Whether the file was already waited for in vain, and is only hoped for. */
export function isBlobLost(engine: BlobEngine, blobId: string) {
  return waitsOf(engine).lost.has(blobId);
}

/**
 * Waits for a file the source has just answered it does not hold, for as long
 * as the returned function is not called.
 */
export function waitForBlob(
  engine: BlobEngine,
  blobId: string,
  listener: Listener
): () => void {
  const { waits } = waitsOf(engine);
  const wait = waits.get(blobId) ?? startWait(engine, blobId);
  wait.listeners.add(listener);

  return () => {
    wait.listeners.delete(listener);
    if (wait.listeners.size > 0 || waits.get(blobId) !== wait) return;
    waits.delete(blobId);
    wait.stop();
  };
}
