/**
 * `blob()` and `createUrlWith()` ask once and answer: the library shows its
 * files through `refreshUrlWith`, a host may still call these two.
 */
import { BlobEngine, type BlobSource } from '@labre/sync';
import { signal } from '@preact/signals-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { ResourceController } from '../resource/resource.js';

const LOGGER = { debug() {}, info() {}, warn() {}, error() {} };

function open(stored: Blob | null, id: string | undefined = 'a') {
  const get = vi.fn(async (): Promise<Blob | null> => stored);
  const source: BlobSource = {
    name: 'host',
    readonly: false,
    get,
    set: async key => key,
    delete: async () => {},
    list: async () => [],
  };
  const controller = new ResourceController(
    signal<string | undefined>(id),
    'Image'
  ).setEngine(new BlobEngine(source, [], LOGGER as never));
  return { controller, get };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  // Neither waits for the file to come.
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('a stored file: its blob, and a URL of the type asked for', async () => {
  const stored = new Blob(['x']);
  const { controller, get } = open(stored);
  const createObjectURL = vi.spyOn(URL, 'createObjectURL');

  expect(await controller.blob()).toBe(stored);
  expect(get).toHaveBeenCalledTimes(1);
  const url = await controller.createUrlWith('image/png');
  expect(url).toMatch(/^blob:/);
  expect((createObjectURL.mock.calls[0]![0] as Blob).type).toBe('image/png');
  expect(get).toHaveBeenCalledTimes(2);
  expect(controller.state$.value.errorMessage).toBeUndefined();
  URL.revokeObjectURL(url!);
});

test.each(['blob', 'createUrlWith'] as const)(
  '%s() on a file that is not stored: null, and the error at once',
  async method => {
    const { controller, get } = open(null);
    expect(await controller[method]()).toBeNull();
    expect(get).toHaveBeenCalledTimes(1);
    expect(controller.state$.value.errorMessage).toBe('Image not found');
  }
);

test('blob() on a source that throws: null, and its own error', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { controller, get } = open(null);
  get.mockRejectedValue(new Error('refused'));
  expect(await controller.blob()).toBeNull();
  expect(controller.state$.value.errorMessage).toBe('Failed to retrieve Image');
  expect(log).toHaveBeenCalledTimes(1);
});
