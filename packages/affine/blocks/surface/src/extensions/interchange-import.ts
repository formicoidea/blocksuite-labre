import { ConnectorElementModel, NoteDisplayMode } from '@labre/affine-model';
import {
  FILE_READONLY_MEANWHILE,
  FileSizeLimitProvider,
  fillPlaceholders,
  NotificationProvider,
  translateKey,
} from '@labre/affine-shared/services';
import { formatSize, openSingleFileWithSpec } from '@labre/affine-shared/utils';
import type { ServiceProvider } from '@labre/global/di';
import { Bound, getCommonBound } from '@labre/global/gfx';
import type { BlockStdScope } from '@labre/std';
import { GfxControllerIdentifier, type GfxModel } from '@labre/std/gfx';

import { DefaultTool } from '../tool/default-tool.js';
import {
  type InterchangeFormat,
  type InterchangeImportCapability,
  InterchangeImportError,
  type InterchangeImportResult,
  type InterchangeNote,
  type InterchangeReport,
  interchangeCapabilities,
  type SerializedElementProps,
} from './interchange.js';
import { isNoteBlock } from './query.js';

/**
 * **The public import API** — what an editor, a host application or a plugin
 * calls to turn a foreign file into a board (`docs/adr/0012`).
 *
 * The registry next door declares WHAT Labre can read; a reader is a pure
 * function of text (P3), and it deliberately stops short of the four things
 * only a caller with an editor in its hands can do: pick the file, mint surface
 * ids and repair the references that named the file's, bring the drawing into
 * view, and say what the import cost. Those four were written once, for BPMN,
 * inside `gfx/bpmn/src/actions.ts`. They are here now because not one line of
 * them was about BPMN: an OWM sketch, a mermaid diagram and an SVG all need the
 * same four, and a second copy of them would be a second set of bugs and a
 * second wording of the same report.
 *
 * Three audiences, and they take different doors:
 *
 * - a **framework command** calls {@link runInterchangeImportFile} with its own
 *   capability, and that is the whole of its import glue;
 * - a **host** (labreapp) builds its own import surface — a drop zone, a
 *   sidepanel, a menu of everything readable — on
 *   {@link interchangeImportersByExtension} to decide WHAT can read the file it
 *   was handed, and {@link importInterchangeFile} to run it: a drop zone
 *   already holds the `File` and must not be answered with a dialog;
 * - **labre-mcp** calls no function here at all. It has no editor, so it calls
 *   `capability.run` directly and writes the props itself, which is exactly the
 *   purity P3 buys.
 */

/* ── Writing what a reader returned ───────────────────────────────────── */

/**
 * Write an imported board onto the surface, and give back the ids it minted.
 *
 * ## The one thing the caller of an importer owes (`docs/adr/0012`, D3)
 *
 * `surface.addElement` mints its own nanoid and ignores any id it is handed —
 * surface identity is Labre's and never the file's — so a connector arrives
 * with `source` / `target` naming the SOURCE FILE's ids. Every element carries
 * its own source id under `interchange[formatId].id`, so the map from file id to
 * surface id is a fold over the very array the reader returned; the second pass
 * rewrites the two endpoints from it. Nothing else is needed, and nothing else
 * is done: an end the map cannot resolve is left exactly as the file wrote it.
 * That keeps the DOCUMENT honest, not the drawing — a connector naming an id no
 * element has routes to an empty path and is invisible on the canvas (it does
 * not crash; `connector-manager.ts` handles the missing connectable) — and an
 * unresolvable name a reader can go and look up in the source file beats one
 * this function quietly invented.
 *
 * The `interchange` payload needs no second pass: it rides in the props as one
 * whole blob and `addElement` writes it with everything else, which is the
 * whole-record LWW the field's own contract asks for (D2).
 *
 * ## The reader's OWN names, and why there is a second map
 *
 * A source id is the file's, and there are two things a reader has to point at
 * that the file never named: an element it MINTED (a framework artefact is
 * routinely several elements — a shape, its compartments, and the group that
 * makes them one thing), and the group membership between them. So a reader may
 * also hand each element a provisional `id` of its own. `surface.addElement`
 * overwrites it with a nanoid and is documented to, which is precisely what
 * makes it safe to use as a local name: it reaches no document, and it is read
 * here and nowhere else.
 *
 * A GROUP's `children` are therefore rewritten BEFORE the group is created, out
 * of the map built so far — which costs nothing and asks the reader for the one
 * thing it can always give: emit an element before the group that holds it. A
 * connector is the opposite case (a flow may be written before either of its
 * ends) and keeps its second pass.
 *
 * Source ids win over provisional ones wherever both could answer, so a reader
 * that mints no local name behaves exactly as it did before this was here.
 *
 * ## Beside what is already drawn
 *
 * A reader writes the coordinates its FILE gave it, so importing the same file
 * twice put the second board exactly on top of the first. The offset is applied
 * here, once, for every framework, because the only thing that knows what the
 * canvas already holds is the function doing the writing — see
 * {@link importOffset}, and note that an empty canvas is left alone. « Drawn »
 * is the elements AND the gfx blocks: a new page already holds its note. What
 * is hidden takes no room.
 *
 * ## A read-only document is answered, not thrown at
 *
 * This is a public API — a host (labre-mcp) writes through it with no command
 * in front of it — so the guard belongs here too and not only at the callers:
 * a readonly document answers the empty array, which is the same "nothing was
 * minted" every other refusal of this function returns, rather than an
 * exception a caller would have to know to catch.
 *
 * @param formatId the format whose payload key carries the source ids — the
 *   `id` of the capability's {@link InterchangeFormat}, and the ONLY thing this
 *   function ever knew about BPMN.
 */
export function materializeInterchangeImport(
  std: BlockStdScope,
  formatId: string,
  elements: readonly SerializedElementProps[],
  options: { onNote?: (note: InterchangeNote) => void } = {}
): string[] {
  const { surface, layer, localVisibility } = std.get(GfxControllerIdentifier);
  if (!surface) return [];
  if (std.store.readonly) return [];

  const shift = importOffset(
    [...(surface.elementModels ?? []), ...blocksOnCanvas(layer)].filter(
      model => !localVisibility?.isHidden(model)
    ),
    elements
  );

  const bySource = new Map<string, string>();
  const byLocal = new Map<string, string>();
  const resolve = (name: string) => bySource.get(name) ?? byLocal.get(name);

  const created = elements.map(props => {
    const written: SerializedElementProps = shift
      ? translateProps(props, shift)
      : { ...props };
    const children = written.children;
    if (
      written.type === 'group' &&
      children !== null &&
      typeof children === 'object'
    ) {
      written.children = Object.fromEntries(
        Object.keys(children as Record<string, unknown>).map(child => [
          resolve(child) ?? child,
          true,
        ])
      );
    }
    // A mind map names its nodes, and each node its parent, the same way
    // (`@labre/affine-gfx-mindmap/interchange`, ADR 0045 amendment of
    // 2026-11-10); its nodes come before it, as a group's members do.
    if (
      written.type === 'mindmap' &&
      children !== null &&
      typeof children === 'object'
    ) {
      written.children = Object.fromEntries(
        Object.entries(children as Record<string, Record<string, unknown>>).map(
          ([node, detail]) => [
            resolve(node) ?? node,
            detail !== null &&
            typeof detail === 'object' &&
            typeof detail.parent === 'string'
              ? { ...detail, parent: resolve(detail.parent) ?? detail.parent }
              : detail,
          ]
        )
      );
    }

    const id = surface.addElement(written);
    const carried = props.interchange as
      | Record<string, { id?: string }>
      | undefined;
    const source = carried?.[formatId]?.id;
    // FIRST wins, matching a reader's own answer to a file that used one id
    // twice: it imports both and says so in a `substituted-id` note, and a flow
    // naming that id means the first of them.
    if (source !== undefined && !bySource.has(source)) bySource.set(source, id);

    const local = props.id;
    if (typeof local === 'string') {
      // FIRST wins here too, and for the same reason — but where a duplicated
      // SOURCE id is the FILE's mistake and the reader has already reported it,
      // a duplicated provisional name is the READER's, and nothing else in the
      // pipeline is in a position to notice. So it is named: every element is
      // still imported, and the remark says which of the two a group or a
      // connector naming it will have landed on.
      if (byLocal.has(local)) {
        // The English is FILLED from the wording rather than restated beside
        // it, so the sentence a host translates and the sentence a playground
        // with no catalogue reads cannot drift apart.
        const messageParams = { name: local };
        options.onNote?.({
          kind: 'substituted-id',
          elementId: id,
          messageKey: IMPORT_DUPLICATE_NAME_KEY,
          message: fillPlaceholders(
            IMPORT_DUPLICATE_NAME_FALLBACK,
            messageParams
          ),
          messageParams,
        });
      } else {
        byLocal.set(local, id);
      }
    }
    return id;
  });

  for (const id of created) {
    const model = surface.getElementById(id);
    if (!(model instanceof ConnectorElementModel)) continue;
    for (const side of ['source', 'target'] as const) {
      const end = model[side];
      if (end?.id === undefined) continue;
      model[side] = { ...end, id: resolve(end.id) ?? end.id };
    }
  }
  return created;
}

/* ── Beside what is already there ─────────────────────────────────────── */

/**
 * The space left between a board that is already drawn and one just imported.
 *
 * Wide enough that the two read as two documents rather than as one crowded
 * sheet, and narrow enough that the viewport fit which follows still shows the
 * new one at a useful zoom.
 */
const IMPORT_BESIDE_GAP = 200;

/**
 * The gfx blocks the canvas shows: the page's note first of all, frames, cards,
 * images. Not a page-only note, which has a box and paints nothing here. Read
 * defensively for the reason {@link importOffset} is.
 */
function blocksOnCanvas(layer: { blocks: GfxModel[] } | undefined) {
  return (layer?.blocks ?? []).filter(
    block =>
      !isNoteBlock(block) || block.props.displayMode !== NoteDisplayMode.DocOnly
  );
}

/** A box off one element's props, or nothing — `[x,y,w,h]`, as the store holds it. */
function propsBound(props: SerializedElementProps): Bound | undefined {
  const xywh = props.xywh;
  if (typeof xywh !== 'string') return undefined;
  try {
    return Bound.deserialize(xywh);
  } catch {
    return undefined;
  }
}

/**
 * How far to move an imported board so it lands BESIDE what is already drawn.
 *
 * ## Why this is the seam's job and not each reader's
 *
 * "What arrives is a NEW board, never a merge" is already this file's rule
 * ({@link importInterchangeFile}) — but a reader has no surface to look at, so
 * it writes the coordinates the FILE gave it, and a second import of the same
 * file therefore landed exactly on top of the first. Every framework had the
 * bug and none of them could fix it: the only thing that knows what the canvas
 * already holds is the function doing the writing.
 *
 * `undefined` on an EMPTY canvas, and deliberately: with nothing to avoid, the
 * board keeps the file's own coordinates, which is what every golden and every
 * round-trip assertion is written against. Only a second import moves, which is
 * exactly the case that was wrong.
 *
 * Connectors are excluded from the measurement for the reason
 * {@link importInterchangeFile} excludes them from the viewport fit: a
 * connector's bound is derived from a path the router has not computed yet, and
 * it answers `[0, 0, 0, 0]` — which would anchor every offset to the origin.
 *
 * The list is read defensively because a SURFACE is not the only thing that ever
 * reaches this function: several framework specs drive the pipeline through a
 * hand-built stub that answers `addElement` and little else. A stub with no
 * elements is an empty canvas, which is the one case that must not move.
 */
function importOffset(
  drawn: readonly { elementBound?: Bound }[],
  arriving: readonly SerializedElementProps[]
): { x: number; y: number } | undefined {
  const occupied = getCommonBound(
    drawn
      .map(model => model.elementBound)
      .filter((bound): bound is Bound => !!bound && bound.w > 0 && bound.h > 0)
  );
  if (!occupied) return undefined;

  const boxes = arriving
    .map(propsBound)
    .filter((bound): bound is Bound => bound !== undefined);
  const incoming = getCommonBound(boxes);
  if (!incoming) return undefined;

  return {
    x: occupied.x + occupied.w + IMPORT_BESIDE_GAP - incoming.x,
    y: occupied.y - incoming.y,
  };
}

/**
 * One element's props, moved.
 *
 * `xywh` and the label boxes, with one exception: a connector end that names no
 * element carries an ABSOLUTE position rather than an anchor within a shape, and
 * an end left behind would stretch the line back to where the file drew it. An
 * end WITH an id carries a fraction of its shape's box and must not be touched.
 *
 * A connector's three label boxes (`labelXYWH`, and ADR 0020's two per-end
 * siblings) are absolute `[x, y, w, h]` in the same space as `xywh`, so they
 * move with everything else. A reader that creates a connector with an end label
 * already positioned — `gfx/uml`'s materializer does — would otherwise drop the
 * text at the origin of a board it was not imported onto.
 */
function translateProps(
  props: SerializedElementProps,
  shift: { x: number; y: number }
): SerializedElementProps {
  const moved: SerializedElementProps = { ...props };
  const bound = propsBound(props);
  if (bound) {
    moved.xywh = new Bound(
      bound.x + shift.x,
      bound.y + shift.y,
      bound.w,
      bound.h
    ).serialize();
  }
  for (const key of ['labelXYWH', 'sourceLabelXYWH', 'targetLabelXYWH']) {
    const box = props[key];
    if (!Array.isArray(box) || box.length !== 4) continue;
    if (!box.every(each => typeof each === 'number')) continue;
    const [x, y, w, h] = box as number[];
    moved[key] = [x + shift.x, y + shift.y, w, h];
  }
  for (const side of ['source', 'target'] as const) {
    const end = props[side] as
      | { id?: string; position?: [number, number] }
      | undefined;
    if (!end || end.id !== undefined || !Array.isArray(end.position)) continue;
    moved[side] = {
      ...end,
      position: [end.position[0] + shift.x, end.position[1] + shift.y],
    };
  }
  return moved;
}

/* ── Saying what it cost ──────────────────────────────────────────────── */

const IMPORT_DONE_KEY = 'com.labre.interchange.import.done';
const IMPORT_DONE_FALLBACK = 'file imported';
const IMPORT_FAILED_KEY = 'com.labre.interchange.import.failed';
const IMPORT_FAILED_FALLBACK = 'This file could not be imported';
/**
 * What an imported sheet is called when neither the file nor the source
 * document names it — resolved HERE, at the creation site, because that is
 * where `std` is (ADR 0023 §3: a seed is translated by whoever writes it, and
 * a pure reader never can). The readers keep the same English text as their
 * own last-resort default, so a headless call still produces a named sheet.
 */
const IMPORT_DEFAULT_NAME_KEY = 'com.labre.interchange.import.default-name';
const IMPORT_DEFAULT_NAME_FALLBACK = 'Imported diagram';
/**
 * The file is larger than the host's `FileSizeLimitProvider` allows — the same
 * ceiling an attachment or an image upload obeys, refused BEFORE a byte of it
 * is read. `{{size}}` is the formatted ceiling, never the file's own size.
 */
const IMPORT_TOO_LARGE_KEY = 'com.labre.interchange.import.too-large';
const IMPORT_TOO_LARGE_FALLBACK =
  'This file is larger than {{size}}, the most this editor imports.';
const IMPORT_REMARKS_KEY = 'com.labre.interchange.import.remarks';
const IMPORT_REMARKS_FALLBACK = 'What the import could not keep as it was';
const IMPORT_CONSOLE_KEY = 'com.labre.interchange.import.console';
const IMPORT_CONSOLE_FALLBACK =
  'remarks — the full report is in the browser console.';
const IMPORT_DRAWN_KEY = 'com.labre.interchange.import.drawn';
const IMPORT_DRAWN_FALLBACK = 'drawn';
const IMPORT_CARRIED_KEY = 'com.labre.interchange.import.carried';
const IMPORT_CARRIED_FALLBACK = 'carried';
const IMPORT_QUARANTINED_KEY = 'com.labre.interchange.import.quarantined';
const IMPORT_QUARANTINED_FALLBACK = 'quarantined';
/**
 * The one remark the MATERIALIZER raises itself (see the provisional-name note
 * on `SerializedElementProps`) — this pipeline's own words about its own
 * substitution, not a reader's, so it is keyed here with the rest of the
 * pipeline's chrome rather than in any one format's table. `{{name}}` is the
 * provisional name the reader minted, filled from `messageParams` by
 * `resolveNoteMessage` exactly as a reader's own remark is.
 */
const IMPORT_DUPLICATE_NAME_KEY =
  'com.labre.interchange.import.duplicate-provisional-name';
const IMPORT_DUPLICATE_NAME_FALLBACK =
  'Two imported elements were handed the same provisional name "{{name}}". Both are on the board; anything referring to that name points at the first of them.';

/**
 * How many remarks the second notification spells out before it hands the
 * reader to the console.
 *
 * A toast is a headline surface: past five lines it stops being read and starts
 * being dismissed, and a report nobody reads is a report that was not written.
 * See {@link reportInterchangeImport} for what the number is a compromise
 * about.
 */
const REMARKS_IN_A_NOTIFICATION = 5;

/**
 * How the format names itself in a sentence: `bpmn` → `BPMN`.
 *
 * A format id is a lower-case key in the document (D2) and a proper noun in the
 * chrome, and the chrome is where a user reads it — "BPMN 2.0", "SVG", "OWM".
 * Upper-casing the declared id rather than adding a `label` field keeps the
 * registry a table of facts about files: there is no second name to keep in
 * step, and no format can be called one thing in its payload and another in the
 * toast. The names this library actually ships are acronyms, which is why the
 * rule is this simple one and not a title-casing.
 */
const formatLabel = (format: InterchangeFormat) => format.id.toUpperCase();

/**
 * One remark's own wording — the reader that produced it had no `std` and
 * could not translate it (P3), so this is where a remark that declared a key
 * (`InterchangeNote.messageKey`) gets it, `{{name}}` holes filled from
 * `messageParams` with no host catalogue exactly as they were filled by the
 * reader's own string interpolation before either field existed. A remark
 * with no key is one that names something out of the file with no sentence
 * shape worth sharing, and is shown as the reader wrote it.
 *
 * The one function every READER of `note.message` goes through — the
 * notification line below (`remarkLine`) and the console table
 * (`reportInterchangeImport`) both resolve through it, so a note keyed via
 * the `TABLE.key[1]` pattern (its OWN fallback, not a hand-rebuilt literal)
 * reads identically in both rather than showing raw `{{tag}}` in the console.
 */
function resolveNoteMessage(std: BlockStdScope, note: InterchangeNote): string {
  return note.messageKey
    ? translateKey(std, note.messageKey, note.message, note.messageParams)
    : note.message;
}

/** One remark, as the line a reader sees. */
function remarkLine(std: BlockStdScope, note: InterchangeNote): string {
  const message = resolveNoteMessage(std, note);
  const subject = note.sourceId ?? note.element;
  return subject ? `${subject}: ${message}` : message;
}

/**
 * The notification seam, or silence.
 *
 * `getOptional`, like every other call site in the library: the host injects a
 * `NotificationService` (labreapp does, the standalone playground does not), and
 * an import that assumed one would be an import the playground cannot run.
 * Nothing here decides that an import failed to happen because nobody was
 * listening — the elements are on the surface either way.
 */
function notifyImport(
  std: BlockStdScope,
  options: {
    title: string;
    message: string;
    accent: 'info' | 'warning' | 'error';
  }
): void {
  std.getOptional(NotificationProvider)?.notify({
    title: options.title,
    message: options.message,
    accent: options.accent,
    // Long enough to read a paragraph of remarks, and still self-dismissing:
    // an import report is not a modal, and a toast the user has to close is a
    // toast that interrupts the next thing they were doing.
    duration: 8000,
  });
}

/**
 * Say what the import did — the summary, and the remarks.
 *
 * ## v1 of ADR 0012's open question 4 ("where does the report live?")
 *
 * The architect's v1: a NOTIFICATION for the summary, and the full notes on a
 * surface that is reachable and honest. Reachable rules out a toast that names
 * a count and drops the list; honest rules out the two things that look easier
 * — writing the notes into the document as a text annotation (which pollutes a
 * board the user did not ask us to draw on, and which the next export would
 * have to explain) and dropping them (the notes are not derivable by re-running
 * anything: the file is gone the moment the picker closes).
 *
 * So: one notification with the counts and the format version, a second with
 * the remarks when there are few enough to read, and `console.table` with all
 * of them, always, whenever there is one. The console is a poor product
 * surface and it is named as one — the deliberate TARGET is the conformity
 * panel, which is where a reader already goes to ask what is wrong with this
 * board, and where an import remark belongs beside a validation finding. This
 * is a stopgap that tells the truth, not the destination.
 *
 * ## The format is a word in the sentence, not a sentence per format
 *
 * The wordings are one set of keys for every format, and the format's own name
 * is composed into them ({@link formatLabel}). The translation seam has no
 * interpolation and no pluralisation — both are the host's — so a countable
 * noun and a proper noun are the largest units this library can hand over
 * without inventing grammar, which is the same argument the three count labels
 * already ran on. The alternative, a key per format, would ask a host to
 * translate "BPMN file imported" and "SVG file imported" as unrelated
 * sentences and would leave every new format silently untranslated.
 */
export function reportInterchangeImport(
  std: BlockStdScope,
  format: InterchangeFormat,
  report: InterchangeReport
): void {
  const label = formatLabel(format);
  const counts = [
    `${report.mapped} ${translateKey(std, IMPORT_DRAWN_KEY, IMPORT_DRAWN_FALLBACK)}`,
    `${report.carried} ${translateKey(std, IMPORT_CARRIED_KEY, IMPORT_CARRIED_FALLBACK)}`,
    `${report.quarantined} ${translateKey(std, IMPORT_QUARANTINED_KEY, IMPORT_QUARANTINED_FALLBACK)}`,
  ].join(' · ');
  // The version the reader actually READ, which is a fact about the file and
  // not about this library — an `exporter` attribute is how a support thread
  // about "bpmn.io drew it differently" gets answered in one line.
  const version = report.sourceVersion;

  notifyImport(std, {
    title: `${label} ${translateKey(std, IMPORT_DONE_KEY, IMPORT_DONE_FALLBACK)}`,
    message: version ? `${counts} — ${label} ${version}` : counts,
    accent: 'info',
  });

  const notes = report.notes;
  if (notes.length === 0) return;

  // Always, and before the second toast: the console line is the one that is
  // still there in ten minutes, and the only place the WHOLE list lands when
  // there are forty of them.
  console.info(
    `[${format.id}] import report — ${counts}${version ? ` — ${label} ${version}` : ''}`
  );
  console.table(
    notes.map(note => ({
      kind: note.kind,
      source: note.sourceId ?? '',
      element: note.element ?? '',
      message: resolveNoteMessage(std, note),
    }))
  );

  notifyImport(std, {
    title: translateKey(std, IMPORT_REMARKS_KEY, IMPORT_REMARKS_FALLBACK),
    message:
      notes.length <= REMARKS_IN_A_NOTIFICATION
        ? notes.map(note => remarkLine(std, note)).join('\n')
        : `${notes.length} ${translateKey(std, IMPORT_CONSOLE_KEY, IMPORT_CONSOLE_FALLBACK)}`,
    // Not `error`, and not `info`: nothing failed — every one of these is
    // something the document KEPT — but each one is a difference between the
    // file the user handed over and the board they are looking at.
    accent: 'warning',
  });
}

/* ── The whole gesture ────────────────────────────────────────────────── */

/**
 * Read a file the user picks with one declared capability, draw it, and say
 * what it cost.
 *
 * Two steps, and neither is re-implemented anywhere: ask for a file, then hand
 * it to {@link importInterchangeFile}, which is the rest of the gesture.
 *
 * ## The picker filter is the FORMAT's, not a table's
 *
 * `{ [mime]: extensions }` straight off the declaration, so a framework that
 * adds a format adds its dialog filter with it and no second file has to agree.
 * A format that declares no mime is offered as `text/plain`, which is what a
 * DSL is — the extensions are the half that matters anyway, and the fallback
 * branch of the picker (`showOpenFilePicker` is absent in Firefox and Safari)
 * puts both halves into `input.accept` precisely because extensions like
 * `.bpmn` are registered with no operating system on earth.
 *
 * The read-only guard is here as well as inside `importInterchangeFile`, and
 * deliberately so: a dialog a document cannot honour should never open in the
 * first place.
 */
export async function runInterchangeImportFile(
  std: BlockStdScope,
  capability: InterchangeImportCapability,
  options: InterchangeImportOptions = {}
): Promise<void> {
  const gfx = std.get(GfxControllerIdentifier);
  if (!gfx.surface || std.store.readonly) return;

  const { format } = capability;
  const file = await openSingleFileWithSpec({
    description: formatLabel(format),
    accept: { [format.mime ?? 'text/plain']: [...format.extensions] },
  });
  // The user closed the picker. Not a failure, and not a notification: they
  // know what they just did.
  if (!file) return;

  await importInterchangeFile(std, capability, file, options);
}

/** What a caller can put between the file's bytes and the declared reader. */
export interface InterchangeImportOptions {
  /**
   * Turn the file's text into the text the reader takes — the seam for a
   * format whose container is not the document.
   *
   * A reader is a PURE, synchronous function of text (`docs/adr/0012` P3), and
   * that is not negotiable: it is what lets labre-mcp call the same function
   * the command calls. Some containers put an asynchronous platform API between
   * the bytes and the document all the same — a `.drawio` file holds its
   * `<mxGraphModel>` as base64 of a raw deflate, and inflating it needs
   * `DecompressionStream` (`gfx/uml/src/drawio-decode.ts`, `docs/adr/0019`);
   * a zipped container would be the next one.
   *
   * So the unwrapping happens HERE, where a caller already has an editor and an
   * `await`, and the reader keeps its purity. Anything this throws is shown as
   * the import's failure notification, exactly as a reader's own refusal is —
   * so the sentence it throws should name what is wrong with the file.
   *
   * Absent for every format whose file IS its document, which is all of them
   * bar one.
   */
  decode?: (text: string, file: File) => string | Promise<string>;
}

/**
 * The import itself, over a file the caller ALREADY HAS: run the declared
 * capability (`docs/adr/0012`), write what it returned, bring it into view, and
 * say what it cost.
 *
 * ## Why this is separate from the picker
 *
 * Because a picker is one way to be handed a file and not the only one. A host
 * drop zone has the `File` the moment somebody lets go of it; so does a paste,
 * an "open with", and a fetch from a document store. Every one of those wants
 * the four steps below and none of them wants a dialog — and a seam that only
 * exists behind `showOpenFilePicker` forces each of them to re-implement the id
 * remapping and the viewport fit, which is the duplication this whole file was
 * written to end.
 *
 * It is also the honest testing seam. A test that has to intercept a MODULE to
 * reach this code is a test coupled to the bundler; passing the file in is one
 * argument, and it means the pipeline is proven the same way in every
 * environment the library runs in. `capability.run` is the same function
 * labre-mcp calls, so a command, a drop zone and the registry cannot read the
 * same file differently — one door, and the registry is the label on it.
 *
 * ## What arrives is a NEW board, never a merge
 *
 * The elements are added beside whatever is already on the surface. That is the
 * bottom row of a reader's own loss table — surface identity across a
 * re-import is lost — and it is the honest behaviour: two boards the user can
 * see and delete beats a merge that silently rewrote artefacts they had edited.
 *
 * ## Failure is an exception, and it says which one
 *
 * A reader THROWS on a file it cannot read, because the five note kinds cannot
 * say "this is not a file I can read" and a report of three zeroes would claim
 * an empty document where there was none. The sentence it throws names which of
 * its refusals it was, so it is shown as it is rather than replaced with a
 * wording of our own that knows less.
 */
export async function importInterchangeFile(
  std: BlockStdScope,
  capability: InterchangeImportCapability,
  file: File,
  options: InterchangeImportOptions = {}
): Promise<void> {
  const gfx = std.get(GfxControllerIdentifier);
  if (!gfx.surface || std.store.readonly) return;

  const { format } = capability;

  // The host's upload ceiling (`FileSizeLimitProvider`, the seam an attachment
  // and an image already obey), checked on the SIZE before the text is read: a
  // reader holds the whole file as a string, and the decode step may multiply
  // it. Optional like every seam — absent, nothing is refused here.
  const maxFileSize = std.getOptional(FileSizeLimitProvider)?.maxFileSize;
  if (maxFileSize !== undefined && file.size > maxFileSize) {
    notifyImport(std, {
      title: translateKey(std, IMPORT_FAILED_KEY, IMPORT_FAILED_FALLBACK),
      message: translateKey(
        std,
        IMPORT_TOO_LARGE_KEY,
        IMPORT_TOO_LARGE_FALLBACK,
        {
          size: formatSize(maxFileSize) ?? String(maxFileSize),
        }
      ),
      accent: 'error',
    });
    return;
  }

  let result: InterchangeImportResult;
  try {
    const text = await file.text();
    // The container, opened — see {@link InterchangeImportOptions.decode}. Inside
    // the same `try` as the reader, deliberately: "this .drawio could not be
    // inflated" and "this is not a BPMN document" are the same event to the
    // person who picked the file, and they take the same notification.
    const source = options.decode ? await options.decode(text, file) : text;
    result = capability.run(source, {
      name:
        file.name.trim() ||
        translateKey(
          std,
          IMPORT_DEFAULT_NAME_KEY,
          IMPORT_DEFAULT_NAME_FALLBACK
        ),
    });
  } catch (error) {
    // `InterchangeImportError` checked FIRST: a reader that throws it declared
    // a key for its own refusal, resolved exactly like a note's `messageKey`
    // (see `remarkLine`, above). Any other `Error` (or a non-`Error` throw)
    // reads as it always did.
    const message =
      error instanceof InterchangeImportError && error.messageKey
        ? translateKey(
            std,
            error.messageKey,
            error.message,
            error.messageParams
          )
        : error instanceof Error
          ? error.message
          : String(error);
    notifyImport(std, {
      title: translateKey(std, IMPORT_FAILED_KEY, IMPORT_FAILED_FALLBACK),
      message,
      accent: 'error',
    });
    return;
  }

  // The guard at the top was a decision taken BEFORE two `await`s, and rights
  // can be lost while they run: a remote cascade turning the store read-only
  // between the picker and this line is the same class of defect as issue #324
  // ("Cannot remove element in readonly mode"). Writing anyway rejects a
  // promise nobody awaits, and returning in silence loses a file the user
  // chose — so it is said, through the channel every other import failure uses.
  if (std.store.readonly) {
    notifyImport(std, {
      title: translateKey(std, IMPORT_FAILED_KEY, IMPORT_FAILED_FALLBACK),
      message: translateKey(std, ...FILE_READONLY_MEANWHILE),
      accent: 'error',
    });
    return;
  }

  // One undo step for the whole file, the way one lane gesture is one step:
  // `captureSync` before opens a boundary, the writes land inside it, and the
  // second one closes it. An import a user has to undo forty times is an import
  // they cannot undo.
  // What the WRITING found that the reading could not: a provisional name the
  // reader handed out twice. Collected here rather than pushed into the
  // reader's own array, which is `readonly` and is the reader's statement about
  // the file — this is a statement about the import.
  const written: InterchangeNote[] = [];
  std.store.captureSync();
  const created = materializeInterchangeImport(
    std,
    format.id,
    result.elements,
    {
      onNote: note => written.push(note),
    }
  );
  std.store.captureSync();

  // …and then bring it into view, which is what template insertion does for
  // the same reason: a board that landed off-screen looks like a command that
  // did nothing. The padding is in MODEL units, so it is divided by the zoom to
  // stay a constant margin on screen — the template panel's own arithmetic.
  //
  // ## Why the empty boxes are dropped, and it is not defensive
  //
  // A connector has no geometry of its own: its bound is derived from the path
  // the connector manager routes between its two ends, and that path is
  // computed on a LATER tick than the `addElement` that created it. Read
  // synchronously here — which is the only moment this function has — every
  // freshly imported connector answers `[0, 0, 0, 0]`, and a common bound that
  // includes the origin stretches from (0, 0) to the far corner of the drawing.
  // A file drawn at x ≈ 100000 (bpmn.io hands those out the moment somebody
  // drags a process across the canvas) then fits a 100000-wide box, and the
  // process the user just imported is a speck in the corner.
  //
  // Dropping zero-area boxes costs nothing and loses nothing: a connector runs
  // BETWEEN two nodes, so once its path settles its bound is already inside
  // theirs, and every artefact a framework pack draws has a positive size by
  // construction. What is left is exactly the shaped elements, which is what
  // "fit the imported board" means.
  const boxes = created
    .map(id => gfx.surface?.getElementById(id)?.elementBound)
    .filter(
      (bound): bound is Bound =>
        bound !== undefined && bound.w > 0 && bound.h > 0
    );
  const bound = getCommonBound(boxes);
  if (bound) {
    const padding = 20 / gfx.viewport.zoom;
    gfx.viewport.setViewportByBound(
      bound,
      [padding, padding, padding, padding],
      true
    );
  }
  gfx.tool.setTool(DefaultTool);

  reportInterchangeImport(
    std,
    format,
    written.length === 0
      ? result.report
      : { ...result.report, notes: [...result.report.notes, ...written] }
  );
}

/* ── What can read a file called this ─────────────────────────────────── */

/**
 * Every registered importer, indexed by the extensions it declares.
 *
 * A LIST per extension, and that is the whole design: `.svg` will be claimed by
 * several frameworks at once, because an SVG is a picture and which framework's
 * vocabulary it is a picture OF is not a fact about the filename. ADR 0012 is
 * explicit that a visual import is heuristic recognition and that the surface
 * must name what it is about to do before the file is read — so this answers
 * "what could read this file", and a UI (or a user) chooses. Anything that
 * silently picked one would be guessing on the user's behalf about the one
 * question they are the only one able to answer.
 *
 * Keys keep their leading dot and are lower-cased, because a file called
 * `Order.BPMN` is the same kind of file as `order.bpmn` and nobody should have
 * to know which. Capabilities keep the registry's own order — sorted by
 * capability id — so a menu built from this map reads the same on every boot.
 *
 * Registration is flag-gated tooling (`docs/adr/0009`), so a framework whose
 * flag is off contributes no row here, and a document a past import wrote keeps
 * every byte it was given.
 */
export function interchangeImportersByExtension(
  provider: ServiceProvider
): Map<string, InterchangeImportCapability[]> {
  const byExtension = new Map<string, InterchangeImportCapability[]>();
  for (const capability of interchangeCapabilities(provider, {
    direction: 'import',
  })) {
    for (const extension of capability.format.extensions) {
      const key = extension.toLowerCase();
      const capabilities = byExtension.get(key);
      if (capabilities) capabilities.push(capability);
      else byExtension.set(key, [capability]);
    }
  }
  return byExtension;
}
