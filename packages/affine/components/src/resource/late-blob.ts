import type { BlobEngine } from '@labre/sync';

/**
 * How long a file that is named but not stored is waited for: six asks over 90
 * seconds. A host answers `set` before its upload ends, so the id reaches the
 * other people on the page before the bytes do.
 */
const RETRY_DELAYS_MS = [2_000, 4_000, 8_000, 16_000, 30_000, 30_000];

export type LateBlobAnswer =
  | { kind: 'found'; blob: Blob }
  | { kind: 'lost' }
  | { kind: 'failed' };

type Listener = (answer: LateBlobAnswer) => void;

type Wait = {
  listeners: Set<Listener>;
  timer?: ReturnType<typeof setTimeout>;
};

/** The waits of one engine, one per file however many blocks show it. */
type EngineWaits = {
  waits: Map<string, Wait>;
  /**
   * Files already waited for in vain. A block scrolled out and back in asks
   * once, as it always did, instead of starting a new round.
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

function settle(engine: BlobEngine, blobId: string, answer: LateBlobAnswer) {
  const { waits, lost } = waitsOf(engine);
  if (answer.kind === 'found') lost.delete(blobId);
  if (answer.kind === 'lost') lost.add(blobId);

  const wait = waits.get(blobId);
  if (!wait) return;
  waits.delete(blobId);
  clearTimeout(wait.timer);
  wait.listeners.forEach(listener => listener(answer));
}

function schedule(
  engine: BlobEngine,
  blobId: string,
  wait: Wait,
  tries: number
) {
  const delay = RETRY_DELAYS_MS[tries];
  if (delay === undefined) {
    settle(engine, blobId, { kind: 'lost' });
    return;
  }

  // Answered or left by its last block while the source was being asked.
  const isOver = () => waitsOf(engine).waits.get(blobId) !== wait;

  wait.timer = setTimeout(() => {
    engine
      .get(blobId)
      .then(blob => {
        if (isOver()) return;
        if (blob) settle(engine, blobId, { kind: 'found', blob });
        else schedule(engine, blobId, wait, tries + 1);
      })
      .catch(err => {
        console.error(err);
        if (!isOver()) settle(engine, blobId, { kind: 'failed' });
      });
  }, delay);
}

/** Tells the blocks that wait for this file that one of them got it. */
export function blobFound(engine: BlobEngine, blobId: string, blob: Blob) {
  settle(engine, blobId, { kind: 'found', blob });
}

/**
 * Waits for a file the source has just answered it does not hold. `listener` is
 * called at most once, unless the returned function was called before. `null`
 * when the file was already waited for in vain: it is lost.
 */
export function waitForBlob(
  engine: BlobEngine,
  blobId: string,
  listener: Listener
): (() => void) | null {
  const { waits, lost } = waitsOf(engine);
  if (lost.has(blobId)) return null;

  let wait = waits.get(blobId);
  if (!wait) {
    wait = { listeners: new Set() };
    waits.set(blobId, wait);
    schedule(engine, blobId, wait, 0);
  }
  const joined = wait;
  joined.listeners.add(listener);

  return () => {
    joined.listeners.delete(listener);
    if (joined.listeners.size > 0 || waits.get(blobId) !== joined) return;
    waits.delete(blobId);
    clearTimeout(joined.timer);
  };
}
