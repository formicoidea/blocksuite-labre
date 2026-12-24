/**
 * A file named before its bytes are stored shows up by itself.
 *
 * A host answers `set` before its upload ends, so the block, and the file id in
 * it, reach the other people on the page first. Their editor asked once, got
 * nothing, and said « Image not found » until the page was reloaded. An author
 * who is offline sends the file minutes later: past the fast asks the block
 * says it is lost, and is still asked for, for an hour, when the network is back
 * and when a block shows it again.
 */
import { BlobEngine, type BlobSource, type BlobState } from '@labre/sync';
import { signal } from '@preact/signals-core';
import { BehaviorSubject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ResourceController } from '../resource/resource.js';

const IDLE: BlobState = {
  uploading: false,
  downloading: false,
  overSize: false,
  errorMessage: null,
  needUpload: false,
  needDownload: false,
};
const LOGGER = { debug() {}, info() {}, warn() {}, error() {} };
const MINUTE = 60_000;
/** Longer than the fast retries together. */
const WELL_AFTER = 10 * MINUTE;
/** The first ask, then the six fast retries. */
const ASKS = 7;

/** One person's engine on `server`, with the state seam a host answers. */
function openEngine(server: Map<string, Blob>) {
  const get = vi.fn(async (key: string) => server.get(key) ?? null);
  const state$ = new BehaviorSubject(IDLE);
  const source: BlobSource = {
    name: 'host',
    readonly: false,
    get,
    set: async key => key,
    delete: async () => {},
    list: async () => [],
    blobState$: () => state$,
  };
  return { engine: new BlobEngine(source, [], LOGGER as never), get, state$ };
}

function show(engine: BlobEngine, id: string | undefined = 'a') {
  const blobId$ = signal<string | undefined>(id);
  const controller = new ResourceController(blobId$, 'Image').setEngine(engine);
  const unsubscribe = controller.subscribe();
  return { blobId$, controller, unsubscribe };
}

const look = ({ controller }: { controller: ResourceController }) => {
  const { state } = controller.resolvedState$.value;
  return { state, shown: controller.blobUrl$.value !== null };
};
const LOADING = { state: 'loading', shown: false };
const SHOWN = { state: 'none', shown: true };
const LOST = { state: 'error', shown: false };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers();
});

describe('a file that is not stored yet', () => {
  test('loads, then shows without a reload', async () => {
    const server = new Map<string, Blob>();
    const block = show(openEngine(server).engine);
    await block.controller.refreshUrlWith();
    expect(look(block)).toEqual(LOADING);

    await vi.advanceTimersByTimeAsync(5_000);
    expect(look(block)).toEqual(LOADING);
    server.set('a', new Blob(['x']));
    await vi.advanceTimersByTimeAsync(WELL_AFTER);
    expect(look(block)).toEqual(SHOWN);
  });

  test('is called lost after the fast asks, and stays so at each reload', async () => {
    const server = new Map<string, Blob>();
    const { engine, get } = openEngine(server);
    const block = show(engine);
    await block.controller.refreshUrlWith();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(look(block)).toEqual(LOADING);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(look(block)).toEqual(LOST);
    expect(block.controller.state$.value.errorMessage).toBe('Image not found');
    expect(get).toHaveBeenCalledTimes(ASKS);

    // A block scrolled back in, or reloaded by hand, does not start over.
    await block.controller.refreshUrlWith();
    expect(look(block)).toEqual(LOST);
    await vi.advanceTimersByTimeAsync(MINUTE / 2);
    expect(get).toHaveBeenCalledTimes(ASKS + 1);

    server.set('a', new Blob(['x']));
    await block.controller.refreshUrlWith();
    expect(look(block)).toEqual(SHOWN);
  });

  test('called lost, shows by itself when it is stored at last', async () => {
    const server = new Map<string, Blob>();
    const { engine } = openEngine(server);
    const blocks = [show(engine), show(engine)];
    await Promise.all(blocks.map(b => b.controller.refreshUrlWith()));
    await vi.advanceTimersByTimeAsync(WELL_AFTER);
    expect(blocks.map(look)).toEqual([LOST, LOST]);

    server.set('a', new Blob(['x']));
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    expect(blocks.map(look)).toEqual([SHOWN, SHOWN]);
  });

  test('called lost, is asked for as soon as the network is back', async () => {
    const server = new Map<string, Blob>();
    const { engine, get } = openEngine(server);
    const block = show(engine);
    await block.controller.refreshUrlWith();
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    expect(look(block)).toEqual(LOST);

    const before = get.mock.calls.length;
    server.set('a', new Blob(['x']));
    window.dispatchEvent(new Event('online'));
    // One ask, even when the network comes and goes.
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(look(block)).toEqual(SHOWN);
    expect(get).toHaveBeenCalledTimes(before + 1);

    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(get).toHaveBeenCalledTimes(before + 1);
  });

  // Two hundred lost pictures in a tab left open made 400 000 asks a week.
  test('called lost, is asked for ever more rarely, then left alone', async () => {
    const server = new Map<string, Blob>();
    const { engine, get } = openEngine(server);
    let block = show(engine);
    await block.controller.refreshUrlWith();
    const asksIn = async (time: number) => {
      const before = get.mock.calls.length;
      await vi.advanceTimersByTimeAsync(time);
      return get.mock.calls.length - before;
    };
    expect(await asksIn(60 * MINUTE)).toBe(19);
    expect(await asksIn(7 * 24 * 60 * MINUTE)).toBe(0);
    expect(look(block)).toEqual(LOST);

    // The network is back: asked at once, each time.
    window.dispatchEvent(new Event('online'));
    expect(await asksIn(60 * MINUTE)).toBe(0);
    expect(get).toHaveBeenCalledTimes(1 + 19 + 1);

    // Scrolled out, then back in: another slow round.
    block.controller.dispose();
    window.dispatchEvent(new Event('online'));
    expect(await asksIn(60 * MINUTE)).toBe(0);
    block = show(engine);
    await block.controller.refreshUrlWith();
    expect(await asksIn(10 * MINUTE)).toBeGreaterThan(2);
    expect(await asksIn(24 * 60 * MINUTE)).toBeLessThan(13);

    server.set('a', new Blob(['x']));
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(look(block)).toEqual(SHOWN);
  });

  test('called lost, stays so through an idle state of the host', async () => {
    const { engine, state$ } = openEngine(new Map());
    const block = show(engine);
    await block.controller.refreshUrlWith();
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    state$.next(IDLE);
    expect(look(block)).toEqual(LOST);
    block.controller.dispose();
  });

  test('is retried once for all the blocks that show it', async () => {
    const server = new Map<string, Blob>();
    const { engine, get } = openEngine(server);
    const blocks = [show(engine), show(engine), show(engine)];
    await Promise.all(blocks.map(b => b.controller.refreshUrlWith()));
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    // One first ask each, as ever; the retries are shared.
    expect(get).toHaveBeenCalledTimes(blocks.length + ASKS - 1);
    expect(blocks.map(look)).toEqual([LOST, LOST, LOST]);
    blocks.forEach(b => b.controller.dispose());
  });

  test('a block that gets it by a reload gives it to the others', async () => {
    const server = new Map<string, Blob>();
    const { engine } = openEngine(server);
    const blocks = [show(engine), show(engine)];
    await Promise.all(blocks.map(b => b.controller.refreshUrlWith()));
    server.set('a', new Blob(['x']));
    await blocks[0]!.controller.refreshUrlWith();
    expect(blocks.map(look)).toEqual([SHOWN, SHOWN]);
  });

  test('is no longer asked for once no block shows it', async () => {
    const { engine, get } = openEngine(new Map());
    const blocks = [show(engine), show(engine)];
    await Promise.all(blocks.map(b => b.controller.refreshUrlWith()));
    blocks[0]!.controller.dispose();
    expect(vi.getTimerCount()).toBe(1);
    blocks[1]!.controller.dispose();
    expect(vi.getTimerCount()).toBe(0);
    expect(get).toHaveBeenCalledTimes(blocks.length);
  });

  test('a block taken away during the ask waits for nothing', async () => {
    const block = show(openEngine(new Map()).engine);
    const asked = block.controller.refreshUrlWith();
    block.controller.dispose();
    await asked;
    expect(vi.getTimerCount()).toBe(0);
  });

  test('a new id drops the wait for the former one', async () => {
    const server = new Map([['b', new Blob(['y'])]]);
    const { engine, get } = openEngine(server);
    const block = show(engine);
    await block.controller.refreshUrlWith();
    block.blobId$.value = 'b';
    await block.controller.refreshUrlWith();
    expect(look(block)).toEqual(SHOWN);
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(WELL_AFTER);
    expect(get.mock.calls.map(([key]) => key)).toEqual(['a', 'b']);
  });

  test('keeps loading through an idle state of the host', async () => {
    const { engine, state$ } = openEngine(new Map());
    const block = show(engine);
    await block.controller.refreshUrlWith();
    state$.next(IDLE);
    expect(look(block)).toEqual(LOADING);
    block.controller.dispose();
  });
});

describe('a real failure keeps its behaviour', () => {
  test('a source that throws is not retried', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { engine, get } = openEngine(new Map());
    get.mockRejectedValue(new Error('refused'));
    const block = show(engine);
    await block.controller.refreshUrlWith();
    expect(look(block)).toEqual(LOST);
    expect(block.controller.state$.value.errorMessage).toBe(
      'Failed to retrieve Image'
    );
    await vi.advanceTimersByTimeAsync(WELL_AFTER);
    expect(get).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });

  test('a source that starts to throw ends the wait', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { engine, get } = openEngine(new Map());
    const block = show(engine);
    await block.controller.refreshUrlWith();
    get.mockRejectedValue(new Error('refused'));
    await vi.advanceTimersByTimeAsync(WELL_AFTER);
    expect(block.controller.state$.value.errorMessage).toBe(
      'Failed to retrieve Image'
    );
    expect(get).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });

  test("the host's own error ends the wait and offers its retry", async () => {
    const { engine, state$ } = openEngine(new Map());
    const block = show(engine);
    await block.controller.refreshUrlWith();
    state$.next({ ...IDLE, errorMessage: 'Upload failed', needUpload: true });
    expect(look(block)).toEqual(LOST);
    expect(block.controller.resolvedState$.value.needUpload).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});
