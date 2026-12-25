# ADR 0067 — The mini app and the dashboard are two packages

- Status: proposed
- Date: 2026-12-23
- Decider: the product owner, who settled on 2026-12-23 that there are two
  packages and that both are published under MPL-2.0. The host contracts below
  await review.
- **Red zone.** Announces two new bundles (`scripts/build-bundles.mjs`) and a
  security boundary. Changes neither. No stored format changes.
- Relates to [ADR 0028](0028-iframe-sandbox-policy.md) and
  [ADR 0047](0047-html-block-frame-served-by-the-host.md) (frames, policies),
  [ADR 0035](0035-core-database-bundle-and-panel-seams.md) (content renders in
  core), [ADR 0048](0048-html-attachment-and-shared-frame.md) and
  [ADR 0065](0065-mini-app-view.md) (mini app storage and seam),
  [ADR 0052](0052-zod-4.md) (the host sets `jitless`).

## Context

A mini app is somebody's html file, run in isolation, connected to a database.
A dashboard is a page of widgets placed on a grid. Core stores and shows the
first through `MiniAppConfig` and knows nothing of the second. The rules, the
isolated frame and the bridge of the mini app, and the format and rules of the
dashboard, are left to each host, which has to write them again.

## Decision

### Two packages

1. **There are two packages because there are two concepts.** One runs foreign
   code safely, the other composes a page. The product owner's argument comes
   first: they are conceptually very different things. The amount of code in
   either plays no part. They are never merged into one package, and neither
   becomes a part of core.
2. **They are named `labre-mini-app` and `labre-dashboard`**, published as
   `@formicoidea/labre-*` and aliased to `@labre/*` like the other bundles. Each
   may depend on core. Neither imports the other, and core imports neither. A
   mini app shown in a dashboard is a widget type that the host declares.
3. **What displays stored content stays in core** (ADR 0035). A host with core
   alone still opens every document that holds a mini app, and shows its card.

|           | Core                                                                         | Package                                                                                 | Host                                                                                             |
| --------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Mini app  | stored import, card, database view, creation commands, copy, `MiniAppConfig` | manifest and file checks, fingerprint, connection matching, frame pages, bridge, limits | rights, consent records, quotas, data access, file and source pickers, screens and their wording |
| Dashboard | computing and drawing of charts and database views                           | document format, placement, concurrent edits, commands, loop check; no grid at first    | rights, sharing, saving, data access, settings screens, its own widgets                          |

4. **Both start as experimental.** Their TypeScript API may change in a minor
   version, and the changeset says so. This never covers what documents hold:
   the stored formats and `window.labre` follow the usual rule, append only.

### The mini app host contract

5. **There are two entries.** The browser entry mounts and connects a frame. The
   server entry has no DOM: it checks a file, an import and a request, and gives
   the two frame pages with their recommended headers.
6. **The browser entry supplies a `MiniAppConfig` for the host to complete.** It
   does not register itself, because a second registration replaces the first
   entirely. The host brings `send(request, signal)`, consent, the pickers and
   the address of the pages.
7. **The package ships the frame pages and their policy**, and the host serves
   them on its own origin. This narrows ADR 0028 and ADR 0047 for this package
   only: core still ships no page and no policy. `srcdoc` is not used, because
   a host's own script policy silently stops it (measured below).
8. **The policy travels in the page, in a `<meta>`, and the package refuses to
   start without proof that it applies.** Before any foreign html is handed
   over, each page provokes one forbidden request and waits for the browser's
   own `securitypolicyviolation` event naming the expected policy. A failed
   request proves nothing: it also fails offline. No proof, or no answer in
   time, is a refusal that the reader sees, never a blank frame.
9. **The headers are recommended, not required.** They add what a `<meta>`
   cannot carry: `sandbox`, `frame-ancestors` and `Connection-Allowlist`. A
   host whose own policy covers every page must exempt these two.
10. **The host declares that it tells its readers about the two known leaks**
    (see the threat model). The option is required and has no default, because
    the package cannot close these leaks in every browser. Another way out is
    reported in private, as [SECURITY.md](../../SECURITY.md) says.
11. **`window.labre` is a public contract.** It holds `version` (new, `1`; a
    reader takes its absence as `1`), `access` (the writes allowed per slot) and
    `request(op, args)`, which never rejects and answers `{ ok: true, value }`
    or `{ ok: false, error }`. Operations and errors are only ever added. A
    breaking change takes a new version, and the frame keeps serving the old
    one, since apps are stored in documents. `baseId` and `sourceId` are opaque
    identifiers to the package.

### The dashboard host contract

12. **The list of widget types is open.** The host passes its types to the
    package. Each declares its size limits, how to check its stored
    configuration, and optionally the page it embeds, for the loop check, and how
    to copy content it keeps apart. The package names no type of its host. A type id is forever. Ids without a
    prefix are reserved; a new host writes `<host>:<type>`.
13. **A widget is drawn by `mount(element, configuration)`**, which returns its
    own cleanup. This is the only drawing contract, so a host keeps its own
    interface framework. It is fixed now, before the package has a grid to use it.
14. **An unknown or unreadable widget stays readable and is never lost.** It
    keeps its key, its place and its raw value. It shows as a card that says so.
    A client that cannot read it does not move, edit, cover or remove it.
15. **The package changes no global setting**, `zod`'s included (ADR 0052).

## Threat model of the mini app

The attacker is the author of the html file. The file may have reached the
reader through a colleague, a template or a copy. The reader's session, the
host's page and the data the reader did not connect are what we protect.

| Protected by the package                                                         | Not protected by the package                                                                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Reading the host's page, its storage or its session (opaque origin)              | **Rights.** The bridge runs in the browser and is not a barrier. The host's server checks every call again, as if the bridge did not exist |
| Direct network access, including by navigating the frame                         | **Allowed CDNs.** Connected data can leave inside the address of a script                                                                  |
| Starting without the policy                                                      | **WebRTC.** It can leave this way too, except in Chrome when the host sends `Connection-Allowlist`                                         |
| Requests outside the manifest, oversized or too frequent, from an honest browser | **Deception.** An app can imitate a form and ask for a password, or show false figures                                                     |
|                                                                                  | **Load.** An app in a loop can freeze the tab in a browser that does not isolate the frame's process                                       |
|                                                                                  | **A careless host** that writes the html into its own page, or serves the frame pages with changed content                                 |

## What was measured

On 2026-12-23, with a throwaway page and a local collector that recorded what it
received, in Chrome 159, Firefox 162 and Playwright's WebKit 27.2, on Windows.
The app tried `fetch`, beacon, WebSocket, image, stylesheet, worker, nested
frame, three navigations (an outside site, a refresh, the host's own origin), an
allowed CDN and WebRTC.

| Setup                                                  | Result                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Frame pages without header or `<meta>`                 | Everything above gets out. Forgetting the headers opens the network             |
| `<meta>` only                                          | Only the CDN address gets out in all three, plus WebRTC in Chrome               |
| All headers                                            | Only the CDN address gets out                                                   |
| Headers without `Connection-Allowlist`                 | Same as `<meta>` only                                                           |
| `<meta>` removed from either page                      | Refused by the proof in all three. The html is never handed over                |
| Host's policy `script-src 'self'` on the app page only | Works, isolation unchanged                                                      |
| The same policy on the frame pages too                 | Nothing runs and nothing answers, hence the refusal on timeout                  |
| `srcdoc`, no served page                               | Same isolation as `<meta>`, but nothing runs under a host's `script-src 'self'` |

- **So isolation holds without headers, except for WebRTC.** The
  `webrtc 'block'` directive has no effect in Chrome. Deleting the constructors
  before writing the html does not help: a nested frame gets new ones.
- **WebRTC is unproven elsewhere.** This WebKit build has none. Firefox sent
  nothing to the collector even in the open setup, yet it gathers candidates
  with or without the header, so we count it as open.
- **Not measured:** Safari itself, mobile browsers, and leaks by DNS or
  preconnection (the open setup recorded none, so the test says nothing).

## Rejected

- **One package for both**, or two folders of core: decision 1.
- **Publishing an existing host's grid as it is.** It would impose its interface
  framework, its components and its wording on every host.
- **Rewriting the grid in Lit now.** Two grids would have to be maintained. We
  reopen this when a second host really needs one.
- **Trusting documentation for the headers.** The first line of the table above
  is what a host gets by forgetting them.
- **Refusing wherever WebRTC is open.** It would shut out Firefox, and the frame
  can only prove that WebRTC is open, not that it is closed.

We also reopen this ADR if a browser stops reporting the enforced policy to the
page, or if one offers a way to close WebRTC without a header.

## Consequences

- Another host gets the file checks, the isolated frame and the bridge. It still
  writes its server and its consent screen.
- Two more bundles join the shared version number. A breaking change that
  decision 4 does not cover is a major version for every package.
- The mini app package carries the measurements above as browser tests.
- A security fix in the frame takes a library release, then an update by each
  host, at its own pace.
- Every stored document loads as before.
- Publication cannot be undone: a published version stays under MPL-2.0.
