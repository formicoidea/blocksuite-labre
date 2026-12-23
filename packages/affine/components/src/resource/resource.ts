import { translateKey } from '@labre/affine-shared/services';
import type { Disposable } from '@labre/global/disposable';
import type { BlockStdScope } from '@labre/std';
import type { BlobEngine, BlobState } from '@labre/sync';
import {
  computed,
  effect,
  type ReadonlySignal,
  signal,
  untracked,
} from '@preact/signals-core';
import type { TemplateResult } from 'lit-html';

import {
  RESOURCE_NOT_FOUND_WORDINGS,
  RESOURCE_RETRIEVE_FAILED_WORDINGS,
} from '../translations.js';
import {
  blobFound,
  isBlobLost,
  type LateBlobAnswer,
  waitForBlob,
} from './late-blob.js';

export type ResourceKind = 'Blob' | 'File' | 'Image';

export type StateKind =
  | 'loading'
  | 'uploading'
  | 'error'
  | 'error:oversize'
  | 'none';

export type StateInfo = {
  icon: TemplateResult;
  title?: string;
  description?: string | null;
};

export type ResolvedStateInfoPart = {
  loading: boolean;
  error: boolean;
  state: StateKind;
  url: string | null;
  needUpload: boolean;
};

export type ResolvedStateInfo = StateInfo & ResolvedStateInfoPart;

export class ResourceController implements Disposable {
  readonly blobUrl$ = signal<string | null>(null);

  // TODO(@fundon): default `loading` status.
  readonly state$ = signal<Partial<BlobState>>({});

  readonly resolvedState$ = computed<ResolvedStateInfoPart>(() => {
    const url = this.blobUrl$.value;
    const {
      needUpload = false,
      uploading = false,
      downloading = false,
      overSize = false,
      errorMessage,
    } = this.state$.value;
    const hasExceeded = overSize;
    const hasError = hasExceeded || Boolean(errorMessage);
    const state = this.determineState(
      hasExceeded,
      hasError,
      uploading,
      downloading
    );

    const loading = state === 'uploading' || state === 'loading';

    return {
      error: hasError,
      needUpload,
      loading,
      state,
      url,
    };
  });

  private engine?: BlobEngine;

  /** The last `refreshUrlWith`: an answer to an earlier one is dropped. */
  private refreshId = 0;

  /** Set while the file is waited for (`late-blob.ts`). */
  private leaveWait: (() => void) | null = null;

  constructor(
    readonly blobId$: ReadonlySignal<string | undefined>,
    readonly kind: ResourceKind = 'File',
    /**
     * Optional: lets `blob()`'s error messages resolve through a host's
     * catalogue. Absent (the common case: most callers construct this
     * controller outside any rendered component), the English fallback shows
     * exactly as before.
     */
    readonly std?: BlockStdScope
  ) {}

  // This is a tradeoff, initializing `Blob Sync Engine`.
  setEngine(engine: BlobEngine) {
    this.engine = engine;
    return this;
  }

  determineState(
    hasExceeded: boolean,
    hasError: boolean,
    uploading: boolean,
    downloading: boolean
  ): StateKind {
    if (hasExceeded) return 'error:oversize';
    if (hasError) return 'error';
    if (uploading) return 'uploading';
    if (downloading) return 'loading';
    return 'none';
  }

  resolveStateWith(
    info: {
      loadingIcon: TemplateResult;
      errorIcon?: TemplateResult;
    } & StateInfo
  ): ResolvedStateInfo {
    const { error, loading, state, url, needUpload } =
      this.resolvedState$.value;

    const { icon, title, description, loadingIcon, errorIcon } = info;

    const result = {
      error,
      loading,
      state,
      icon,
      title,
      description,
      url,
      needUpload,
    };

    if (loading) {
      result.icon = loadingIcon ?? icon;
    } else if (error) {
      result.icon = errorIcon ?? icon;
      result.description = this.state$.value.errorMessage ?? description;
    }

    return result;
  }

  updateState(state: Partial<BlobState>) {
    // `peek()`, never `.value`: merging must not subscribe whatever effect
    // happens to be running to `state$`, otherwise the write below re-runs
    // that effect, which writes again — see `subscribe()` and issue #319.
    this.state$.value = { ...this.state$.peek(), ...state };
  }

  // The explicit return type keeps declaration emit off signals-core's
  // `DisposeFn`, whose `[Symbol.dispose]` member tsc cannot serialize.
  subscribe(): () => void {
    return effect(() => {
      // Only the blob id is tracked: a new id re-runs the effect, nothing else
      // does. The subscription body stays `untracked` because a host whose
      // `blobState$` replays on subscribe (a `BehaviorSubject`) writes `state$`
      // synchronously from inside this very effect; tracked, that write would
      // re-run the effect, re-subscribe, replay, write again — until
      // signals-core gives up with `Cycle detected` (issue #319).
      const blobId = this.blobId$.value;
      if (!blobId) return;

      return untracked(() => {
        const blobState$ = this.engine?.blobState$(blobId);
        if (!blobState$) return;

        const subscription = blobState$.subscribe(state => {
          let { uploading, downloading, errorMessage } = state;
          if (state.overSize) {
            uploading = false;
            downloading = false;
          } else if ((uploading || downloading) && errorMessage) {
            errorMessage = null;
          }

          if (this.leaveWait) {
            // The host knows better than a retry what went wrong; any other
            // state leaves the block loading, or lost.
            const { errorMessage: lost } = this.state$.peek();
            if (state.overSize || errorMessage) this.stopWaiting();
            else if (lost && !uploading) errorMessage = lost;
            else downloading = !uploading;
          }

          // A later emission can land while some unrelated effect is being
          // evaluated; it must not become a dependency of that effect either.
          untracked(() =>
            this.updateState({ ...state, uploading, downloading, errorMessage })
          );
        });

        return () => subscription.unsubscribe();
      });
    });
  }

  /**
   * Asks for the file once. One that is named but not stored yet reads as
   * « not found », though it may land a second later: to show a file, use
   * `refreshUrlWith`, which waits for it.
   */
  async blob() {
    const blobId = this.blobId$.peek();
    if (!blobId) return null;

    let blob: Blob | null = null;
    let wordings: typeof RESOURCE_NOT_FOUND_WORDINGS | null = null;

    try {
      if (!this.engine) throw new Error('Blob engine is not initialized');
      blob = (await this.engine.get(blobId)) ?? null;
      if (!blob) wordings = RESOURCE_NOT_FOUND_WORDINGS;
    } catch (err) {
      console.error(err);
      wordings = RESOURCE_RETRIEVE_FAILED_WORDINGS;
    }

    if (wordings) this.updateState({ errorMessage: this.word(wordings) });

    return blob;
  }

  /**
   * An object URL on what `blob()` answers, or `null`. The caller revokes it:
   * `dispose` only releases the one in `blobUrl$`.
   */
  async createUrlWith(type?: string) {
    let blob = await this.blob();
    if (!blob) return null;

    if (type) blob = new Blob([blob], { type });

    return URL.createObjectURL(blob);
  }

  private word(wordings: typeof RESOURCE_NOT_FOUND_WORDINGS) {
    const wording = wordings[this.kind];
    return this.std ? translateKey(this.std, ...wording) : wording[1];
  }

  private stopWaiting() {
    this.leaveWait?.();
    this.leaveWait = null;
  }

  private fail(wordings: typeof RESOURCE_NOT_FOUND_WORDINGS) {
    this.updateState({ downloading: false, errorMessage: this.word(wordings) });
  }

  private show(blob: Blob, type?: string) {
    const prevUrl = this.blobUrl$.peek();

    this.blobUrl$.value = URL.createObjectURL(
      type ? new Blob([blob], { type }) : blob
    );

    // Releases the previous url.
    if (prevUrl) URL.revokeObjectURL(prevUrl);
  }

  /**
   * Asks for the file and shows it. One the source does not hold yet is waited
   * for, still loading, after this has resolved.
   */
  async refreshUrlWith(type?: string) {
    this.stopWaiting();
    const refreshId = ++this.refreshId;

    // Resets the state.
    this.state$.value = {};

    const blobId = this.blobId$.peek();
    if (!blobId) return;

    const { engine } = this;
    let blob: Blob | null;
    try {
      if (!engine) throw new Error('Blob engine is not initialized');
      blob = await engine.get(blobId);
    } catch (err) {
      console.error(err);
      if (refreshId === this.refreshId) {
        this.fail(RESOURCE_RETRIEVE_FAILED_WORDINGS);
      }
      return;
    }

    if (blob) blobFound(engine, blobId, blob);
    // Taken away, or asked for something else, meanwhile.
    if (refreshId !== this.refreshId) return;
    if (blob) {
      this.show(blob, type);
      return;
    }

    this.leaveWait = waitForBlob(engine, blobId, (answer: LateBlobAnswer) => {
      // A lost file is still waited for.
      if (answer.kind !== 'lost') this.leaveWait = null;
      if (answer.kind === 'found') {
        this.updateState({ downloading: false, errorMessage: null });
        this.show(answer.blob, type);
      } else {
        this.fail(
          answer.kind === 'lost'
            ? RESOURCE_NOT_FOUND_WORDINGS
            : RESOURCE_RETRIEVE_FAILED_WORDINGS
        );
      }
    });
    if (isBlobLost(engine, blobId)) this.fail(RESOURCE_NOT_FOUND_WORDINGS);
    else this.updateState({ downloading: true });
  }

  // Re-upload to the server.
  async upload() {
    const blobId = this.blobId$.peek();
    if (!blobId) return;

    const state = this.state$.peek();
    if (!state.needUpload) return;
    if (state.uploading) return;

    // Resets the state.
    this.state$.value = {};

    return await this.engine?.upload(blobId);
  }

  dispose() {
    this.stopWaiting();
    this.refreshId++;

    const url = this.blobUrl$.peek();
    if (!url) return;

    // Releases the current url.
    URL.revokeObjectURL(url);
  }
}
