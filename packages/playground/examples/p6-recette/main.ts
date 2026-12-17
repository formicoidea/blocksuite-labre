/**
 * Banc de recette P6 (« Mise en avant », plan « Dashboard V3 », PRD lot C):
 * a page of its own, opened at /examples/p6-recette/, to validate the three
 * visual states of the editor side with the PO:
 *
 * 1. normal: a featured passage keeps its layout, a thin bar in the margin
 *    and a badge in the right gutter; a featured frame, an outline;
 * 2. focus: hover the badge, or reach it with Tab: its name shows, the bar
 *    or the outline thickens, an opaque focus ring;
 * 3. arrival: « Revenir à la cible » finds a passage in its canvas note when
 *    the canvas is open, or else opens the view the target lives in and
 *    brings back the exact selection (blocks selected, frame fitted).
 *
 * The bench renders the widget every host mounts, in the form the PO chose
 * (2026-12-16): in the page, the bar in the left margin and a round flag
 * right after the thread counter; on the canvas, the outline and a flag left
 * of the frame's top-left corner. Its blue is Labre's, set by `index.html`
 * through `--labre-featured-color` as the shell does. A thread counter sits
 * on the first featured block and on the frame, so the two marks are seen
 * together; the narrow column stands in for the shell with its fil open (an
 * editor 27px wider than its blocks on the right). « Mesurer » lists, per
 * badge, what it covers (thread mark, text, drag handle, frame title,
 * editor's edge), its room to the thread mark on its row, and the contrast
 * of its icon and its bar, in the current theme. The counter on « Décision »
 * can be set, since a real one is not capped.
 *
 * The host here is the smallest stand-in for `FeaturedService`: an in-memory
 * list, deduplicated by the key the library hands over. It persists nothing
 * and stands in for no hosted event: the document's thread, attributions and
 * rights belong to the Labre shell, never to this bench. The excerpts listed
 * are `featuredExcerpt` read live from the document, so a correction shows at
 * once without a second request.
 *
 * French copy is written here on purpose: a dev bench outside every bundle,
 * not library chrome, so no `com.labre.*` key.
 */
import '../../style.css';

import {
  type FeaturedEntry,
  featuredExcerpt,
  FeaturedExtension,
  featuredKey,
  type FeatureRequest,
  featuredTargetMode,
  revealFeaturedTarget,
  type ThreadMark,
  ThreadMarksExtension,
} from '@labre/affine/shared/services';
import {
  GfxBlockElementModel,
  GfxControllerIdentifier,
} from '@labre/affine/std/gfx';
import { type Store, Text } from '@labre/affine/store';
import { TestWorkspace } from '@labre/affine/store/test';
import type { TestAffineEditorContainer } from '@labre/integration-test';
import { effects as itEffects } from '@labre/integration-test/effects';
import { getTestStoreManager } from '@labre/integration-test/store';
import { getTestViewManager } from '@labre/integration-test/view';
import { effect, signal } from '@preact/signals-core';

itEffects();

const FRAME_XYWH = '[0,0,720,420]';
/** How many host requests the bench keeps on screen. */
const LOG_LINES = 8;

interface Seeded {
  store: Store;
  decision: string[];
  owner: string[];
  frameId: string;
}

function seed(): Seeded {
  const collection = new TestWorkspace({ id: 'p6-recette' });
  collection.storeExtensions = getTestStoreManager().get('store');
  collection.start();
  // A doc is only created once the workspace's meta exists (the starter's
  // `initStarterDocCollection` does the same).
  collection.meta.initialize();
  const doc = collection.createDoc('compte-rendu');
  const store = doc.getStore();
  const ids: string[] = [];
  let frameId = '';
  doc.load(() => {
    const pageId = store.addBlock('affine:page', {
      title: new Text('Compte rendu · comité release'),
    });
    const surfaceId = store.addBlock('affine:surface', {}, pageId);
    const noteId = store.addBlock('affine:note', {}, pageId);
    const paragraph = (text: string, type = 'text') =>
      ids.push(
        store.addBlock(
          'affine:paragraph',
          { type, text: new Text(text) },
          noteId
        )
      );
    paragraph('Contexte', 'h2');
    paragraph(
      'Trois tickets bloquants restent ouverts sur le module paiement.'
    );
    paragraph('Décision', 'h2');
    paragraph('La livraison est décalée au 15 janvier.');
    paragraph(
      'Le correctif de facturation passe en priorité et la recette reprend lundi.'
    );
    paragraph('Responsable', 'h2');
    paragraph('Léa pilote le réassort, Sam suit la recette.');
    paragraph('Ce paragraphe ne porte aucune mise en avant.');
    frameId = store.addBlock(
      'affine:frame',
      { title: new Text('Plan de release'), xywh: FRAME_XYWH },
      surfaceId
    );
  });
  store.resetHistory();
  return {
    store,
    decision: [ids[3], ids[4]].filter((id): id is string => Boolean(id)),
    owner: [ids[6]].filter((id): id is string => Boolean(id)),
    frameId,
  };
}

const seeded = seed();

/** The host stand-in: one entry per key, ids of its own. */
const entries = signal<readonly FeaturedEntry[]>([
  {
    id: 'entry-1',
    canRemove: true,
    target: { kind: 'blocks', blockIds: seeded.decision },
  },
  {
    id: 'entry-2',
    canRemove: true,
    target: { kind: 'blocks', blockIds: seeded.owner },
  },
  {
    id: 'entry-3',
    canRemove: true,
    target: { kind: 'frame', frameId: seeded.frameId },
  },
]);
let lastEntry = entries.value.length;
const requests = signal<readonly string[]>([]);

const log = (line: string) => {
  requests.value = [line, ...requests.value].slice(0, LOG_LINES);
};

const featuredExtension = FeaturedExtension({
  featured$: entries,
  feature: ({ key, target }: FeatureRequest) => {
    if (
      entries.value.some(
        entry => featuredKey(seeded.store.id, entry.target) === key
      )
    ) {
      log(`feature · ${key} · déjà connue, aucune nouvelle entrée`);
      return;
    }
    lastEntry++;
    entries.value = [
      ...entries.value,
      { id: `entry-${lastEntry}`, canRemove: true, target },
    ];
    log(`feature · ${key} · nouvelle entrée`);
  },
  unfeature: id => {
    entries.value = entries.value.filter(entry => entry.id !== id);
    log('unfeature · ' + id);
  },
  open: entryId => log(`open · ${entryId}`),
});

/** Two digits on the frame: the widest counter a mark must clear. */
const PASSAGE_MESSAGES = 3;
const FRAME_MESSAGES = 12;
/** A discussion on the first featured block and on the frame. */
const threadMarks = signal<readonly ThreadMark[]>([
  {
    targetType: 'block',
    targetId: seeded.decision[0] ?? '',
    count: PASSAGE_MESSAGES,
    unread: true,
  },
  {
    targetType: 'block',
    targetId: seeded.frameId,
    count: FRAME_MESSAGES,
    unread: false,
  },
]);
const threadMarksExtension = ThreadMarksExtension({
  marks$: threadMarks,
  openThread: ({ targetId }) => log(`openThread · ${targetId}`),
});

const views = getTestViewManager();
const editor = document.createElement(
  'affine-editor-container'
) as TestAffineEditorContainer;
editor.doc = seeded.store;
editor.pageSpecs = [
  ...views.get('page'),
  featuredExtension,
  threadMarksExtension,
];
editor.edgelessSpecs = [
  ...views.get('edgeless'),
  featuredExtension,
  threadMarksExtension,
];
const column = document.getElementById('editor');
column?.append(editor);

// A fresh canvas may restore the zoom of a wider column. Fit the sample
// without selecting it, so normal and "return to target" remain distinct.
const SAMPLE_PADDING: [number, number, number, number] = [40, 40, 40, 40];
function fitSampleFrame() {
  if (editor.mode !== 'edgeless') return;
  const gfx = editor.std.getOptional(GfxControllerIdentifier);
  const frame = gfx?.getElementById(seeded.frameId);
  if (gfx && frame instanceof GfxBlockElementModel) {
    gfx.viewport.setViewportByBound(frame.elementBound, SAMPLE_PADDING);
  }
}
if (column) {
  new ResizeObserver(() => requestAnimationFrame(fitSampleFrame)).observe(
    column
  );
}

async function showView(mode: 'page' | 'edgeless') {
  editor.switchEditor(mode);
  await editor.updateComplete;
  await new Promise(resolve => requestAnimationFrame(resolve));
  fitSampleFrame();
  repaint();
}

async function reveal(entry: FeaturedEntry) {
  // A passage is found in its canvas note too: the canvas stays open.
  if (
    editor.mode === 'edgeless' &&
    revealFeaturedTarget(editor.std, entry.target)
  ) {
    log(`revealFeaturedTarget · ${entry.id} · trouvée sur le canevas`);
    return;
  }
  const mode = featuredTargetMode(entry.target);
  if (editor.mode !== mode) {
    editor.switchEditor(mode);
    await editor.updateComplete;
    // The new view's blocks mount on the next frame.
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
  const found = revealFeaturedTarget(editor.std, entry.target);
  log(`revealFeaturedTarget · ${entry.id} · ${found ? 'trouvée' : 'disparue'}`);
}

function button(label: string, onClick: () => unknown) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.addEventListener('click', async () => {
    try {
      await onClick();
    } catch (error) {
      console.error(error);
    }
  });
  return element;
}

function section(title: string, ...children: Node[]) {
  const fragment = document.createDocumentFragment();
  const heading = document.createElement('h2');
  heading.textContent = title;
  fragment.append(heading, ...children);
  return fragment;
}

function paragraph(text: string) {
  const element = document.createElement('p');
  element.textContent = text;
  return element;
}

/** How far left of a block the drag handle reaches (list item). */
const HANDLE_REACH = 34;
const HANDLE_WIDTH = 32;
/** WCAG 1.4.11: an icon or a bar against what is next to it. */
const NON_TEXT_CONTRAST = 3;
const LUMINANCE_OFFSET = 0.05;

/**
 * The counter on « Décision » is not capped: set it to 12, 99, 100 or a long
 * number to check that the flag keeps its distance or drops below.
 */
function counterInput() {
  const wrapper = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '1';
  input.value = String(PASSAGE_MESSAGES);
  input.addEventListener('change', () => {
    const count = Math.max(1, Math.trunc(Number(input.value)) || 1);
    threadMarks.value = threadMarks.value.map((mark, index) =>
      index === 0 ? { ...mark, count } : mark
    );
    repaint();
  });
  wrapper.append('Discussions sur « Décision » ', input);
  return wrapper;
}

function checkbox(label: string, onChange: (checked: boolean) => void) {
  const wrapper = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.addEventListener('change', () => onChange(input.checked));
  wrapper.append(input, ` ${label}`);
  return wrapper;
}

/** Repaint the marks now; the widgets follow a window resize. */
function repaint() {
  window.dispatchEvent(new Event('resize'));
  requestAnimationFrame(() => requestAnimationFrame(measure));
}

/** Elements matching `selector` in the shadow roots of the `hosts`. */
function inShadow(hosts: string, selector: string) {
  return [...document.querySelectorAll(hosts)].flatMap(host => [
    ...(host.shadowRoot?.querySelectorAll<HTMLElement>(selector) ?? []),
  ]);
}

const overlaps = (a: DOMRect, b: DOMRect) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// WCAG 2.x relative luminance, its constants as the definition states them.
const CHANNEL_MAX = 255;
const LINEAR_BELOW = 0.03928;
const LINEAR_SLOPE = 12.92;
const GAMMA_OFFSET = 0.055;
const GAMMA_SCALE = 1.055;
const GAMMA = 2.4;
const RED_WEIGHT = 0.2126;
const GREEN_WEIGHT = 0.7152;
const BLUE_WEIGHT = 0.0722;
const RATIO_DIGITS = 2;
// The numbers of a computed colour. Matches "47", "148", "0.5" in
// "rgba(47, 148, 213, 0.5)"; rejects the letters and the commas.
// https://regex101.com/?regex=%5B%5Cd.%5D%2B&testString=rgba(47%2C%20148%2C%20213%2C%200.5)
const COLOR_NUMBERS = /[\d.]+/g;

function luminance(color: string) {
  const channels = (color.match(COLOR_NUMBERS) ?? []).map(Number);
  const linear = (value: number) => {
    const c = value / CHANNEL_MAX;
    return c <= LINEAR_BELOW
      ? c / LINEAR_SLOPE
      : ((c + GAMMA_OFFSET) / GAMMA_SCALE) ** GAMMA;
  };
  return [RED_WEIGHT, GREEN_WEIGHT, BLUE_WEIGHT].reduce(
    (sum, weight, index) => sum + weight * linear(channels[index] ?? 0),
    0
  );
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  const ratio =
    ((high ?? 0) + LUMINANCE_OFFSET) / ((low ?? 0) + LUMINANCE_OFFSET);
  const verdict = ratio >= NON_TEXT_CONTRAST ? 'conforme' : 'insuffisant';
  return `${ratio.toFixed(RATIO_DIGITS)}:1 ${verdict}`;
}

const report = document.createElement('ul');
report.setAttribute('aria-live', 'polite');

/** What each badge covers, and the contrast of its icon and its bar. */
function measure() {
  // What the editor shows: its client box, the scrollbar excluded.
  const box = editor.querySelector(
    '.affine-page-viewport, .affine-edgeless-viewport'
  );
  const viewport = box
    ? new DOMRect(
        box.getBoundingClientRect().left + box.clientLeft,
        box.getBoundingClientRect().top,
        box.clientWidth,
        box.clientHeight
      )
    : undefined;
  const blocks = [
    ...editor.querySelectorAll('affine-paragraph, affine-list'),
  ].map(block => block.getBoundingClientRect());
  const obstacles: [string, DOMRect[]][] = [
    [
      'fil',
      inShadow('affine-thread-marks-widget', '.thread-mark').map(mark =>
        mark.getBoundingClientRect()
      ),
    ],
    [
      'texte',
      [...editor.querySelectorAll('[data-v-root="true"]')].map(text =>
        text.getBoundingClientRect()
      ),
    ],
    [
      'poignée',
      editor.mode === 'page'
        ? blocks.map(
            rect =>
              new DOMRect(
                rect.left - HANDLE_REACH,
                rect.top,
                HANDLE_WIDTH,
                rect.height
              )
          )
        : [],
    ],
    [
      'titre du cadre',
      inShadow('affine-frame-title-widget', 'affine-frame-title').map(title =>
        title.getBoundingClientRect()
      ),
    ],
  ];
  const page = getComputedStyle(document.body).backgroundColor;
  report.replaceChildren(
    ...inShadow('affine-featured-marks-widget', '.featured-badge').map(
      badge => {
        const rect = badge.getBoundingClientRect();
        const covered = obstacles
          .filter(([, rects]) => rects.some(other => overlaps(rect, other)))
          .map(([name]) => name);
        if (
          viewport &&
          (rect.left < viewport.left || rect.right > viewport.right)
        ) {
          covered.push('bord de l’éditeur');
        }
        // The horizontal room left to the nearest thread mark on its row.
        const gaps = obstacles[0]?.[1]
          .filter(other => other.top < rect.bottom && rect.top < other.bottom)
          .map(other =>
            Math.max(other.left - rect.right, rect.left - other.right)
          );
        const style = getComputedStyle(badge);
        const bar = badge.nextElementSibling;
        const barColor = bar
          ? getComputedStyle(bar).borderTopColor ||
            getComputedStyle(bar).backgroundColor
          : '';
        const item = document.createElement('li');
        item.textContent = [
          `${editor.mode} · ${badge.dataset.entryId}`,
          `icône ${contrast(style.color, style.backgroundColor)}`,
          bar?.classList.contains('featured-bar')
            ? `trait ${contrast(getComputedStyle(bar).backgroundColor, page)}`
            : `contour ${contrast(barColor, page)}`,
          gaps?.length
            ? `écart au fil ${Math.min(...gaps).toFixed(1)} px`
            : 'pas de fil sur sa ligne',
          covered.length > 0
            ? `chevauche : ${covered.join(', ')}`
            : 'aucun chevauchement',
        ].join(' · ');
        return item;
      }
    )
  );
}

const bench = document.getElementById('bench');
const list = document.createElement('ol');
const requestList = document.createElement('ul');

bench?.append(
  section(
    'États à valider',
    paragraph(
      '1 · Normal : au chargement, deux passages et le cadre (vue Canevas).'
    ),
    paragraph('2 · Focus : survoler un repère, ou l’atteindre avec Tab.'),
    paragraph('3 · Arrivée : « Revenir à la cible » ci-dessous.'),
    paragraph(
      'Geste : sélectionner des blocs ou un cadre, puis « … › Feature in ' +
        'workspace » ou Ctrl/Cmd+Alt+F.'
    ),
    button('Vue Page', () => showView('page')),
    button('Vue Canevas', () => showView('edgeless'))
  ),
  section(
    'Contrôles de recette',
    paragraph(
      'Le passage « Décision » et le cadre portent aussi un fil : le ' +
        'compteur de discussion et le repère se voient ensemble.'
    ),
    counterInput(),
    checkbox('Zone étroite (Fil ouvert)', checked => {
      column?.classList.toggle('narrow', checked);
      repaint();
    }),
    checkbox('Thème sombre', checked => {
      document.documentElement.dataset.theme = checked ? 'dark' : 'light';
      repaint();
    }),
    button('Mesurer', measure),
    report
  ),
  section('Mises en avant (extrait vivant)', list),
  section('Reçu par l’hôte', requestList)
);

function renderList() {
  list.replaceChildren(
    ...entries.value.map(entry => {
      const item = document.createElement('li');
      const excerpt = document.createElement('div');
      excerpt.className = 'excerpt';
      excerpt.textContent =
        featuredExcerpt(seeded.store, entry.target) || '(cible disparue)';
      item.append(
        `${entry.id} · ${entry.target.kind}`,
        excerpt,
        button('Revenir à la cible', () => reveal(entry))
      );
      return item;
    })
  );
}

effect(() => {
  entries.value;
  renderList();
});
effect(() => {
  requestList.replaceChildren(
    ...requests.value.map(line => {
      const item = document.createElement('li');
      item.textContent = line;
      return item;
    })
  );
});
// The excerpts are live: a correction in the editor shows here at once.
seeded.store.spaceDoc.on('update', renderList);
editor.updateComplete.then(repaint, console.error);
