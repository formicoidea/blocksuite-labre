# Slide masks

The built-in **Slides** category of the Templates panel: 16:9 masks a deck
starts from. Each mask is one 1600 × 900 frame (the frame menu's `16:9`
preset) holding its title, texts, dashed fill zones, rules, a footer and a
slide number. Masks are data (`masks.ts`), projected by one builder
(`build.ts`) with one typography and one palette (`consts.ts`).

The set was drawn from the PO's reference deck, 146 pitch.com-style slides,
clustered into layout families. One mask per family that frames, shapes,
texts, connectors and tables can build; the rest is deferred below.

A **placeholder** mask stands for artwork the canvas does not draw (a chart,
a photo, a device frame): it keeps the place with the same dashed grey zone a
picture gets, labelled `Chart`, `Image` or `Screen`, and the author replaces
the zone with the real thing (the shape toolbar's "Replace with image"). The
Gantt plan duplicates the `Other` → Gantt chart template on purpose: a deck
wants it as a slide, in the deck's own type and paper.

## Families

| Family                | Reference slides   | Mask                             | Status      |
| --------------------- | ------------------ | -------------------------------- | ----------- |
| Cover                 | 1, 3               | `cover` (Cover)                  | built       |
| Cover with picture    | 2, 5, 6, 7         | `cover-image` (Cover with image) | built       |
| Section divider       | 4, 6, 7            | `section` (Section)              | built       |
| Statement             | 9, 10, 33          | `statement` (Statement)          | built       |
| Agenda                | 75–84              | `agenda` (Agenda)                | built       |
| Text and picture      | 11–20, 23          | `text-image` (Text and image)    | built       |
| Picture with caption  | 8, 41, 42          | `full-image` (Full image)        | built       |
| Two columns           | 32, 35, 36         | `two-columns` (Two columns)      | built       |
| Three or four columns | 30, 37, 38, 40     | `three-columns` (Three columns)  | built       |
| Points grid           | 28, 39             | `six-points` (Six points)        | built       |
| Picture cards         | 24–27, 92, 93, 146 | `image-cards` (Image cards)      | built       |
| Key figures           | 120–128            | `key-figures` (Key figures)      | built       |
| Timeline              | 65, 68, 70, 71     | `timeline` (Timeline)            | built       |
| Roadmap by quarter    | 66, 67, 72         | `roadmap` (Roadmap)              | built       |
| Process               | 61, 64, 69         | `process` (Process)              | built       |
| 2 × 2 matrix          | 62, 63             | `matrix` (Two-by-two matrix)     | built       |
| Venn                  | 58, 59             | `venn` (Venn diagram)            | built       |
| Market size           | 56, 57             | `market-size` (Market size)      | built       |
| Org chart             | 96–98              | `org-chart` (Org chart)          | built       |
| Pricing               | 115–118            | `pricing` (Pricing)              | built       |
| Logo wall             | 111–114            | `logo-wall` (Logo wall)          | built       |
| Quote                 | 99–102             | `quote` (Quote)                  | built       |
| Testimonials          | 103–110            | `testimonials` (Testimonials)    | built       |
| Team                  | 87–91, 94, 95      | `team` (Team)                    | built       |
| Contact               | 85, 86             | `contact` (Contact)              | built       |
| Gantt plan            | 73, 74             | `gantt` (Gantt plan)             | built       |
| Funnel                | 60                 | `funnel` (Funnel)                | built       |
| Data table            | 52–55              | `data-table` (Data table)        | built       |
| Table and text        | 52–55              | `table-text` (Table and text)    | built       |
| Feature comparison    | 119                | `compare` (Feature comparison)   | built       |
| Chart and text        | 43–51              | `chart-text` (Chart and text)    | placeholder |
| Three charts          | 51                 | `three-charts` (Three charts)    | placeholder |
| Photo collage         | 21, 22, 129        | `collage` (Text and collage)     | placeholder |
| Picture bento         | 130, 131           | `bento` (Picture bento)          | placeholder |
| Picture grid          | 132, 133           | `image-grid` (Picture grid)      | placeholder |
| Feature bento         | 134–136            | `feature-bento` (Feature bento)  | placeholder |
| Phone mockup          | 137–143            | `phone` (Phone mockup)           | placeholder |
| Tablet mockup         | 144, 145           | `tablet` (Tablet mockup)         | placeholder |
| Laptop mockup         | none               | `laptop` (Laptop mockup)         | placeholder |
| Watch mockup          | none               | `watch` (Watch mockup)           | placeholder |

## Deferred

- **A chart drawn from a data series** (reference slides 43–51): the canvas has
  no chart element, so `chart-text` and `three-charts` keep a dashed `Chart`
  zone the author replaces with a picture of the chart. Lifting it means a chart
  element with its data, not a mask.

## Choices

- **One paper**: every mask is a white slide that turns dark grey on a dark
  canvas. The section, statement and quote masks were once black
  (`inverse`); the PO wants a deck on white throughout (recette of 0.60).
  Colours are the base palette's `{ light, dark }` pairs or values readable
  on both papers, never a raw hex: a mask's elements carry no role, so a dark
  canvas paints them as stored (ADR 0039).
- **Words in ink**: every word reaches WCAG AA (4.5:1) on both sides of the
  paper. The base palette has no grey that does (`#929292` on white is
  3.1:1), so a secondary line is ink and its tone is its size; the medium
  grey stays for rules and outlines (3:1).
- **Type** is `HEADING_SCALE` × 1.5: slide title = H1, headings = H3, body
  = 15 px body, display = the doc title, a key figure = twice the title.
- **A table is a table**: an `affine:table` in a note with no paper, border or
  shadow, which the frame owns like its elements. The note is canvas-only (a
  slide adds nothing to the document's page) and scaled by the type factor, so a
  cell reads at the slide's body size. The words follow the theme's text colour,
  as in every table. An editor whose `table` flag is off does not list these
  masks (`Template.requiresBlock`).
- **The funnel's bands** are polygons cut from one triangle, their corners in 0-1
  fractions of each band's box: resized together, their sides stay aligned.
- **Slide number**: written once at insertion (`numberSlide`), the frame's
  rank in presentation order. The frame title is the tile's name.
