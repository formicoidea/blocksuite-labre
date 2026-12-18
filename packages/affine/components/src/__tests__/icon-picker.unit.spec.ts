/**
 * What it would have caught on the icon data: the default page and base
 * glyphs or the framework glyphs missing from the list, a struck logo still
 * offered or no longer painted, a framework glyph that a host rule on `svg`
 * can resize or whose shapes parse outside the SVG namespace (drawn blank in
 * a browser), two instances sharing a gradient id, a chart glyph offered twice
 * or not found under the label of the chart type.
 *
 * The picker's elements, mounted on their own: the tabbed `affine-icon-picker`,
 * its emoji half (emoji-mart's picker, the callout's since the picker was
 * unified with it) and its icon half.
 *
 * What it would have caught on the emoji half:
 * - a pick that does not come out as `{ type: 'emoji', unicode }`;
 * - emoji-mart's own words (search, categories, skin tones) left in English
 *   instead of read through the `com.labre.*` wordings and the host's
 *   `translation`;
 * - `rememberRecent: false` still writing the picks to `localStorage`, or
 *   taking "Frequently used" away from every picker opened after it until the
 *   page reloads (emoji-mart keeps its categories at module level and spliced
 *   the empty `frequent` one out of them: a host's `openIconPicker` with
 *   `rememberRecent: false` then cost every callout its row);
 * - emoji-mart, built imperatively, left behind with its document listeners
 *   when the panel goes (the callout's emoji menu once leaked one per opening);
 * - the one-tab picker (the callout's) still drawing a tab bar or a frame
 *   around emoji-mart's own.
 */
import { type LitElement, nothing, render } from 'lit';
import { beforeAll, describe, expect, test } from 'vitest';

import type { AffineIconPickerPanel } from '../icon-picker/affine-icon-picker-panel.js';
import type { AffineEmojiPickerPanel } from '../icon-picker/emoji-picker-panel.js';
import {
  DEFAULT_ICON_COLOR,
  filterIcons,
  findIcon,
  getIcons,
  ICON_COLORS,
  renderAffineIcon,
} from '../icon-picker/icon-data.js';
import { effects } from '../icon-picker/index.js';
import {
  pushRecent,
  readRecent,
  RECENT_ICONS_KEY,
} from '../icon-picker/recent-store.js';
import { IconType, type IconPickerSelectDetail } from '../icon-picker/types.js';

beforeAll(() => {
  effects();
});

const mount = async <T extends LitElement>(element: T): Promise<T> => {
  document.body.append(element);
  await element.updateComplete;
  return element;
};

/** emoji-mart's shadow root inside an emoji panel, once its init has run. */
async function emojiMart(panel: HTMLElement): Promise<ShadowRoot> {
  for (let i = 0; i < 40; i++) {
    const root = panel.shadowRoot?.querySelector('em-emoji-picker')?.shadowRoot;
    if (root?.querySelector('.category button[aria-label]')) return root;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error('emoji-mart drew no emoji');
}

const cells = (root: HTMLElement) => [
  ...(root.shadowRoot?.querySelectorAll<HTMLElement>('.picker-cell') ?? []),
];

describe('icon data', () => {
  test('offers the two Labre marks without offering the former brand', () => {
    const icons = getIcons();
    for (const word of ['labre', 'poisson']) {
      expect(filterIcons(icons, word).map(icon => icon.name)).toEqual([
        'Labre',
        'LabreColor',
      ]);
    }
    expect(icons.some(icon => icon.name === 'AfFiNe')).toBe(false);
    expect(renderAffineIcon('AfFiNe')).not.toBe(nothing);
  });

  test('offers icons without their Icon suffix', () => {
    const icons = getIcons();

    expect(icons.length).toBeGreaterThan(100);
    expect(icons.some(icon => icon.name === 'Search')).toBe(true);
    expect(icons.every(icon => !icon.name.endsWith('Icon'))).toBe(true);
  });

  test('filters on camel-case words of the name', () => {
    const filtered = filterIcons(getIcons(), 'collection');

    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every(icon => /collection/i.test(icon.name))).toBe(true);
  });

  test('offers the default page and base glyphs right after the Labre marks', () => {
    const names = getIcons().map(icon => icon.name);
    expect(names.slice(0, 4)).toEqual(['Labre', 'LabreColor', 'Page', 'Table']);
    // Offered once, under the id documents already store.
    expect(names.filter(name => name === 'Table')).toHaveLength(1);
    expect(filterIcons(getIcons(), 'base').map(icon => icon.name)).toContain(
      'Table'
    );
  });

  test('groups the chart glyphs under their stable ids and keeps them scalable', () => {
    const icons = getIcons();
    const figures = filterIcons(icons, 'graphique');
    expect(filterIcons(icons, 'Diagrammes')).toEqual(figures);
    const names = figures.map(icon => icon.name);
    expect(names).toEqual([
      'Number',
      'ChartBar',
      'ChartBarHorizontal',
      'ChartLine',
      'ChartBoxplot',
      'ChartDonut',
      'ChartPanel',
      'ChartTreemap',
      'ChartScatter',
      'ChartQuadrant',
      'MapPanel',
      'ChartMapClusters',
      'ChartMapPies',
      'ChartSankey',
      'ChartGraph',
      'ChartChord',
    ]);
    const host = document.createElement('span');
    for (const { name } of figures) {
      expect(
        icons.filter(icon => icon.name === name),
        name
      ).toHaveLength(1);
      render(renderAffineIcon(name, { width: '100%', height: '100%' }), host);
      const svg = host.querySelector('svg');
      expect(svg?.getAttribute('width'), name).toBe('100%');
      expect(svg?.getAttribute('height'), name).toBe('100%');
      expect(svg?.firstElementChild?.namespaceURI, name).toBe(
        'http://www.w3.org/2000/svg'
      );
      expect(svg?.outerHTML, name).toContain('currentColor');
    }
  });

  test.each([
    [' Boîte à moustaches ', 'ChartBoxplot'],
    ['boite a moustache', 'ChartBoxplot'],
    ['box plot', 'ChartBoxplot'],
    ['Diagramme de Sankey', 'ChartSankey'],
    ['évolution', 'ChartLine'],
    ['carte proportionnelle', 'ChartTreemap'],
    ['diagramme en cordes', 'ChartChord'],
    ['graphe circulaire', 'ChartGraph'],
    ['camembert', 'ChartPanel'],
    ['indicateur', 'Number'],
    ['carte de points', 'MapPanel'],
    ['points agrégés', 'ChartMapClusters'],
    ['nuage de points', 'ChartScatter'],
  ])('finds %s by its chart label', (query, expected) => {
    const names = filterIcons(getIcons(), query).map(icon => icon.name);
    expect(names).toContain(expected);
  });

  test('offers the struck logo variants no more, yet still paints them', () => {
    const names = getIcons().map(icon => icon.name);
    for (const name of [
      'Logo2',
      'Logo2Duotone',
      'Logo3',
      'Logo3Duotone',
      'Logo4Duotone',
    ]) {
      expect(names, name).not.toContain(name);
      expect(renderAffineIcon(name), name).not.toBe(nothing);
    }
    for (const name of ['Logo1', 'Logo1Duotone', 'Logo4']) {
      expect(names, name).toContain(name);
    }
  });

  test('offers every framework glyph as drawn and tinted with the picked colour', () => {
    const frameworks = getIcons().filter(icon =>
      icon.name.startsWith('Framework')
    );
    expect(frameworks).toHaveLength(18);

    const paint = (name: string) => {
      const host = document.createElement('div');
      render(findIcon(name)!.render(), host);
      return host;
    };
    for (const icon of frameworks) {
      const drawn = paint(icon.name);
      // A nested <svg> is resized by any host rule on `svg`.
      expect(drawn.querySelectorAll('svg'), icon.name).toHaveLength(1);
      // An \`html\` fragment inside the <svg> parses as XHTML and paints nothing.
      const shapes = [...drawn.querySelectorAll('svg *')];
      expect(shapes.length, icon.name).toBeGreaterThan(0);
      expect(
        shapes.filter(el => el.namespaceURI !== 'http://www.w3.org/2000/svg'),
        icon.name
      ).toEqual([]);
      expect(drawn.innerHTML.includes('currentColor'), icon.name).toBe(
        icon.name.endsWith('Color')
      );
    }
  });

  test('gives each painted gradient its own id', () => {
    const ids = [0, 1].map(() => {
      const host = document.createElement('div');
      render(findIcon('FrameworkWardleyColor')!.render(), host);
      return host.querySelector('linearGradient')?.id;
    });
    expect(ids[0]).toBeTruthy();
    expect(ids[0]).not.toBe(ids[1]);
  });

  test('offers the grey of the default page glyph, verbatim', () => {
    // A host stores and validates this exact string.
    expect(ICON_COLORS.find(color => color.name === 'slate')?.value).toBe(
      'var(--affine-text-secondary-color, #475569)'
    );
  });

  test('an unknown icon name renders nothing rather than throwing', () => {
    expect(renderAffineIcon('NotAnIconWeShip')).toBe(nothing);
  });
});

describe('recent store', () => {
  test('keeps the most recent first, de-duplicated and capped at ten', () => {
    const key = 'affine:icon-picker:test-recents';

    for (const value of ['a', 'b', 'c', 'a']) pushRecent(key, value);
    expect(readRecent(key)).toEqual(['a', 'c', 'b']);

    for (let i = 0; i < 12; i++) pushRecent(key, `x${i}`);
    expect(readRecent(key)).toHaveLength(10);
    expect(readRecent(key)[0]).toBe('x11');
  });
});

describe('affine-icon-picker', () => {
  test('opens on the Icons tab and switches to Emoji', async () => {
    const picker = await mount(
      Object.assign(document.createElement('affine-icon-picker'), {
        rememberRecent: false,
      })
    );

    const tab = (value: string) =>
      picker.shadowRoot?.querySelector<HTMLElement>(`[data-tab="${value}"]`);

    expect(tab('icons')?.dataset.active).toBe('true');
    expect(
      picker.shadowRoot?.querySelector('affine-icon-picker-panel')
    ).not.toBeNull();

    tab('emoji')?.click();
    await picker.updateComplete;

    expect(tab('emoji')?.dataset.active).toBe('true');
    expect(
      picker.shadowRoot?.querySelector('affine-emoji-picker-panel')
    ).not.toBeNull();
  });

  test('Remove emits a null selection', async () => {
    const picker = await mount(
      Object.assign(document.createElement('affine-icon-picker'), {
        rememberRecent: false,
      })
    );

    const details: IconPickerSelectDetail[] = [];
    picker.addEventListener('select', event =>
      details.push((event as CustomEvent<IconPickerSelectDetail>).detail)
    );

    picker.shadowRoot
      ?.querySelector<HTMLElement>('[data-testid="icon-picker-remove"]')
      ?.click();

    expect(details).toEqual([null]);
  });

  test('one tab and no Remove: no tab bar, no frame, emoji-mart alone', async () => {
    const picker = await mount(
      Object.assign(document.createElement('affine-icon-picker'), {
        rememberRecent: false,
        tabs: ['emoji'] as const,
        showRemove: false,
      })
    );

    // `activeTab` still says 'icons' (its default): a tab not offered falls
    // back to the first one that is.
    expect(picker.activeTab).toBe('icons');
    expect(picker.shadowRoot?.querySelector('header')).toBeNull();
    expect(picker.hasAttribute('data-bare')).toBe(true);
    const panel = picker.shadowRoot?.querySelector('affine-emoji-picker-panel');
    expect(panel).not.toBeNull();
    expect(panel?.framed).toBe(false);
    picker.remove();
  });

  test('two tabs: the frame is drawn and the emoji panel fills it', async () => {
    const picker = await mount(
      Object.assign(document.createElement('affine-icon-picker'), {
        rememberRecent: false,
        activeTab: 'emoji' as const,
      })
    );

    expect(picker.hasAttribute('data-bare')).toBe(false);
    expect(
      picker.shadowRoot?.querySelector('affine-emoji-picker-panel')?.framed
    ).toBe(true);
    picker.remove();
  });

  test('the Remove affordance can be hidden', async () => {
    const picker = await mount(
      Object.assign(document.createElement('affine-icon-picker'), {
        rememberRecent: false,
        showRemove: false,
      })
    );

    expect(
      picker.shadowRoot?.querySelector('[data-testid="icon-picker-remove"]')
    ).toBeNull();
  });
});

describe('affine-emoji-picker-panel', () => {
  const openPanel = async (
    props: Partial<AffineEmojiPickerPanel> = {}
  ): Promise<AffineEmojiPickerPanel> =>
    mount(
      Object.assign(document.createElement('affine-emoji-picker-panel'), {
        rememberRecent: false,
        ...props,
      })
    );

  test('picking an emoji emits its unicode', async () => {
    const panel = await openPanel();
    const details: IconPickerSelectDetail[] = [];
    panel.addEventListener('select', event =>
      details.push((event as CustomEvent<IconPickerSelectDetail>).detail)
    );

    const button = (await emojiMart(panel)).querySelector<HTMLElement>(
      '.category button[aria-label]'
    )!;
    button.click();

    expect(details).toEqual([
      { type: IconType.Emoji, unicode: button.getAttribute('aria-label') },
    ]);
    panel.remove();
  });

  test("emoji-mart's words come from the wordings, English by default", async () => {
    const english = await emojiMart(await openPanel());
    expect(english.querySelector('input')?.getAttribute('placeholder')).toBe(
      'Search'
    );
    expect(
      [...english.querySelectorAll('.category .sticky')].map(
        heading => heading.textContent
      )
    ).toContain('Food & Drink');
    document.body.innerHTML = '';

    const catalogue: Record<string, string> = {
      'com.labre.filterable-list.search-placeholder': 'Rechercher',
      'com.labre.emoji-group.foods': 'Nourriture',
    };
    const translated = await emojiMart(
      await openPanel({ translation: { t: key => catalogue[key] } })
    );
    expect(translated.querySelector('input')?.getAttribute('placeholder')).toBe(
      'Rechercher'
    );
    const headings = [...translated.querySelectorAll('.category .sticky')].map(
      heading => heading.textContent
    );
    expect(headings).toContain('Nourriture');
    expect(headings).toContain('Animals & Nature');
    document.body.innerHTML = '';
  });

  test('rememberRecent off shows no frequent row and stores no pick', async () => {
    localStorage.removeItem('emoji-mart.frequently');
    const root = await emojiMart(await openPanel({ rememberRecent: false }));

    expect(root.querySelector('.category[data-id="frequent"] button')).toBe(
      null
    );
    root.querySelector<HTMLElement>('.category button[aria-label]')!.click();
    expect(localStorage.getItem('emoji-mart.frequently')).toBeNull();
    document.body.innerHTML = '';
  });

  test('a picker without recents leaves "Frequently used" to the next one', async () => {
    localStorage.removeItem('emoji-mart.frequently');
    const without = await emojiMart(await openPanel({ rememberRecent: false }));
    expect(without.querySelector('.category[data-id="frequent"]')).toBeNull();
    document.body.innerHTML = '';

    const next = await emojiMart(await openPanel({ rememberRecent: true }));

    expect(next.querySelector('.category[data-id="frequent"]')).not.toBeNull();
    document.body.innerHTML = '';
  });

  test('emoji-mart is unmounted with the panel', async () => {
    const panel = await openPanel();
    await emojiMart(panel);

    panel.remove();

    expect(panel.shadowRoot?.querySelector('em-emoji-picker')).toBeNull();
  });
});

describe('affine-icon-picker-panel', () => {
  const openPanel = async (): Promise<AffineIconPickerPanel> =>
    mount(
      Object.assign(document.createElement('affine-icon-picker-panel'), {
        rememberRecent: false,
      })
    );

  test('keeps old logos out of recent picks and uses independent fish gradients', async () => {
    localStorage.setItem(RECENT_ICONS_KEY, 'AfFiNe,Labre,Search');
    const panel = await mount(
      document.createElement('affine-icon-picker-panel')
    );
    await panel.updateComplete;
    try {
      const buttons = cells(panel);
      expect(buttons.some(b => b.dataset.iconName === 'AfFiNe')).toBe(false);
      expect(buttons.slice(0, 2).map(b => b.dataset.iconName)).toEqual([
        'Labre',
        'Search',
      ]);
      const fish = buttons.filter(b => b.dataset.iconName?.startsWith('Labre'));
      expect(fish).toHaveLength(3);
      const gradients = fish.map(b => b.querySelector('linearGradient'));
      expect(new Set(gradients.map(g => g?.id)).size).toBe(3);
      expect(
        gradients.map(g => g?.querySelector('stop')?.getAttribute('stop-color'))
      ).toEqual([
        'var(--labre-fish-blue, #2f7de1)',
        'var(--labre-fish-blue, #2f7de1)',
        'currentColor',
      ]);
    } finally {
      panel.remove();
      localStorage.removeItem(RECENT_ICONS_KEY);
    }
  });

  test('filtering narrows the rendered grid and picking emits name + colour', async () => {
    const panel = await openPanel();

    const input = panel.shadowRoot?.querySelector('input');
    if (!input) throw new Error('missing filter input');
    input.value = 'collection';
    input.dispatchEvent(new Event('input'));
    await panel.updateComplete;

    const details: IconPickerSelectDetail[] = [];
    panel.addEventListener('select', event =>
      details.push((event as CustomEvent<IconPickerSelectDetail>).detail)
    );

    const cell = cells(panel).find(
      candidate => candidate.dataset.iconName === 'AddCollection'
    );
    expect(cell).toBeDefined();
    cell?.click();

    expect(details).toEqual([
      {
        type: IconType.AffineIcon,
        name: 'AddCollection',
        color: DEFAULT_ICON_COLOR,
      },
    ]);
  });

  test('a colour picked in the menu is carried by the next selection', async () => {
    const panel = await openPanel();

    const input = panel.shadowRoot?.querySelector('input');
    if (!input) throw new Error('missing filter input');
    input.value = 'collection';
    input.dispatchEvent(new Event('input'));
    await panel.updateComplete;

    panel.shadowRoot
      ?.querySelector<HTMLElement>('[data-testid="icon-color-trigger"]')
      ?.click();
    await panel.updateComplete;

    panel.shadowRoot
      ?.querySelector<HTMLElement>('[data-color-name="red"]')
      ?.click();
    await panel.updateComplete;

    const details: IconPickerSelectDetail[] = [];
    panel.addEventListener('select', event =>
      details.push((event as CustomEvent<IconPickerSelectDetail>).detail)
    );
    cells(panel)
      .find(candidate => candidate.dataset.iconName === 'AddCollection')
      ?.click();

    const [detail] = details;
    expect(detail && 'color' in detail && detail.color).toContain(
      'callout-icon-red'
    );
  });
});
