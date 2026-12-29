# Lessons learned

Each entry: what happened, then the rule we keep. Sources are the library's
own history and the Labre application that consumes it (the `labre` repo,
its `docs/adr/0002` and `docs/feature-flags.md`).

## From the host application (integration)

1. **Two copies of the library in one bundle.** The marketing site installed
   with npm; the editor was depended on under two names (an alias and an exact
   pin), so npm made two folders and Vite bundled both. The second copy
   re-registered every service and crashed at runtime with
   "Service already exists". The build was green.
   _Rule:_ one copy, checked by a build script that counts copies in the
   output. Use pnpm or dedupe. See [integrate/01-install.md](integrate/01-install.md).

2. **Vite's dependency optimizer does not run vanilla-extract.** In dev, the
   library's `.css.ts` files executed with no file scope and styles broke.
   Excluding the packages from the optimizer stranded deep CommonJS deps.
   _Rule:_ externalize `.css.ts` files in `optimizeDeps` with the snippet in
   [integrate/06-build-tooling.md](integrate/06-build-tooling.md).

3. **Hot reload of a host-defined custom element.** HMR re-evaluated the
   container module into a new class the tag was not bound to; `new
   Container()` threw "illegal constructor" and the page hung.
   _Rule:_ the module that defines the container accepts hot updates by
   reloading the page.

4. **Extensionless relative imports in the published bundles.** Node and
   Vitest refused `./store-manager`. Fixed in the bundle compiler (0.30.2).
   _Rule:_ the published output must resolve under plain Node ESM. The
   release audit checks it. Hosts inline the scope in Vitest anyway.

5. **A flag is three-state, not boolean.** In one week: a console-disabled
   flag vanished from the payload and was read as "enabled"; a stored local
   preference re-enabled a killed framework with no way out; applying "missing
   means off" to every key hid attachments and links, because those keys were
   never created in the flag service.
   _Rule:_ the library states its default (absent means enabled). The host
   applies "missing means off" only to keys it created.

6. **A flag once removed a schema.** A client with the flag off could not
   understand documents containing the block. Copy, duplicate and resave
   dropped the content silently.
   _Rule:_ ADR 0009. Flags gate tooling, never content.

7. **Six weeks of library in one version jump.** Three compile breaks and one
   silent behaviour change (the framework descriptor shape).
   _Rule:_ upgrade in small hops. Type list-shaped contracts as
   `Record<FrameworkId, …>` so a new framework is a compile error, not a
   missing button. Derive order from `FRAMEWORK_DESCRIPTORS`, never restate it.

8. **signals-core 1.14 changed `batch()`.** A batch ending on its initial value
   notifies nobody, so "toggle off then on to refresh" became a no-op and
   toolbar buttons froze.
   _Rule:_ never force a repaint by toggling a value. Bump a revision counter.
   Declare peer versions as a real contract.

9. **A network default pointed at a third party.** The link preview service
   called an AFFiNE worker, and offered no way to add an `Authorization`
   header, so the host re-implemented the query.
   _Rule:_ every network call in the library has an injectable endpoint and
   `fetch`. The default respects privacy.

10. **Optional providers fail silently.** No notification provider: the whole
    import report vanished. No pivot picker: the "link to a record" button never
    existed. No quick search: the link command was gated off.
    _Rule:_ the seams table in [integrate/04-host-seams.md](integrate/04-host-seams.md)
    says what disappears. Keep it current.

11. **The library's default UI fought the host shell.** The artefact catalogue
    drew its own side panel next to the application's rail: two sidebars.
    _Rule:_ the host can replace a default UI through an extension. It must
    not pass `null`, which would remove the button too.

12. **`meta.initialize()` before hydration wiped the corpus.** A fresh empty
    `pages` array won the Y.Map key conflict against the persisted one.
    _Rule:_ hydrate the workspace root document first, then initialize meta.
    See [integrate/05-persistence-and-sync.md](integrate/05-persistence-and-sync.md).

13. **The app built on a class marked test-only.** `TestWorkspace` was the
    only exported workspace for months.
    _Rule:_ production code uses `WorkspaceImpl` (ADR 0004). Nothing under
    `store/test` is for hosts.

14. **A reading panel that only opened for one framework.** Seven frameworks
    shipped with the registration line missing. The product owner found it by
    clicking.
    _Rule:_ coverage tests mount the real extensions and read the container
    back, instead of importing the exported constant.

15. **Boards that re-implemented the base class.** EDGY and Cynefin boards
    copied the background overrides instead of extending
    `FrameworkBackgroundElementModel`, so `instanceof` skipped them and dropped
    elements sank under the board.
    _Rule:_ extend the shared base. A copy is a future bug.

## From the library itself (contributing)

16. **Commit scopes are the upstream list.** There is no `wardley` scope. A
    `feat(wardley): …` subject is rejected by the hook and by the PR title
    check. Use `edgeless` for canvas frameworks, `blocks` when unsure. The
    subject must be sentence-case or fully lowercase.

17. **CI typechecks everything, tests included.** A green `vitest` plus a
    partial `tsc -b <package>` can still fail CI: the partial build may reuse
    a cached `.tsbuildinfo` and skip a new test file. Run `tsc -b --force`
    on the package after adding a test.

18. **Agent worktrees fork from a stale base.** A worktree cut from an old
    mirror produced a 2211-file pull request. Always check `git log -1`
    against `origin/blocksuite-labre-main` before starting.

19. **Worktrees are checked out with CRLF.** `prettier --check` then flags every
    file. Check with `--end-of-line auto`, or check the committed blobs.

20. **The GitHub default branch is `main`, which is dead.** A pull request
    against it shows thousands of files. Target `blocksuite-labre-main`. A
    `Closes #N` in a PR body does not auto-close on a non-default branch:
    close issues by hand.

21. **Squash merges break stacked PRs.** Branch off `blocksuite-labre-main`,
    merge it in to sync (merge commits are fine, the squash flattens them).
    If a stack must be repaired, rebase onto main and push a new branch with a
    replacement PR.

22. **npm masks an expired token as a 404.** `npm publish` on a scoped package
    with a dead token returns "404 Not Found", never a login prompt. Run
    `npm whoami` first.

23. **The frame-time benchmark is load-sensitive.** The Wardley validation
    benchmark ("under 16 ms") fails about one run in three under load. Rerun
    it alone before calling it a regression.

24. **The playground browser pane is not a test oracle.** Console probes cannot
    subscribe to the app's signals (Vite serves a second signals-core
    instance), synthetic keydown events do not drive the dispatcher. Use the
    integration suite for keyboard paths, and read app state rather than
    subscribing to it.

25. **A compartment sized by the author's newlines.** A framework tier is
    created with `hasMaxWidth`, so the canvas renderer WRAPS a long signature
    before it paints it — and a layout that counted `\n` put a six-line stack
    back into a three-line box, through the separator under it.
    _Rule:_ a compartment is sized by what is PAINTED. Measure with the
    renderer's own `wrapText` and `getLineHeight` (`gfx/text`), never a line
    count.

26. **An emptied tier deleted out of its own group.** The canvas text editor
    deletes a text committed empty, which is right for a text somebody
    abandoned and wrong for a COMPARTMENT: the classifier lost its name
    compartment and the next double-click fell through to the shape's own
    invisible inner text.
    _Rule:_ a text carrying a `role` and a fixed width is a compartment tier. It
    survives being emptied, placeholder and all; a roled label with no
    `hasMaxWidth` — a Wardley label, a BPMN name — is still deleted.

27. **A generous grab the dispatcher never honoured.** Connector end labels
    were picked within 24 units of an arrowhead, but a connector's hit test is
    its LINE — 8 units off the stroke, plus half its width — so anywhere past
    that the double-click reached no view at all and the editor's add-text-here
    handler answered it instead.
    _Rule:_ a gesture's reach is the element's `includesPoint`, not the
    picker's. Widening one without the other writes dead code.

28. **A package's own Vite cache ran the tests against an older engine.** Adding
    a rule family to `blocks/surface` and a rule using it to `gfx/uml` made 177
    of the UML package's 194 unit tests fail with
    `RULE_FAMILIES[rule.family] is not a function` — the pack was right and the
    engine it ran against was not the one on disk. `gfx/uml/node_modules/.vite`
    held a pre-bundled copy of the surface package from before the edit, and the
    stack trace pointed into the current source through a stale source map, so
    the quoted line did not exist at that line number.
    _Rule:_ a cross-package change that fails impossibly in one package's unit
    suite — a symbol the source plainly exports reading as `undefined`, a stack
    frame quoting a line the file does not have — is a stale
    `<package>/node_modules/.vite`. Delete it and re-run before debugging the
    code.

29. **A key to the notation that read differently on every board.** The shared
    legend engine opened a section on the first row that LIT, so the order of
    the sub-titles was a property of the board rather than of the framework: a
    BPMN pool holding a user task but no plain task listed Gateways and Flows
    ahead of Activities, and the same pool with a plain task added read another
    way again. A legend is a KEY — the same notation must read the same way
    every time, and only the rows may change.
    _Rule:_ when a derivation groups rows into declared buckets, open the
    buckets from the DECLARATION and drop the empty ones at the end. Opening
    them from the data lets the data decide the shape as well as the content.

30. **One axis of `overflow` was asked for, two were granted.** A toolbar popup
    (`components/src/toolbar/menu-button.ts`) sets `overflow-y: auto` and says
    nothing about `overflow-x`. CSS Overflow computes a `visible` axis to `auto`
    as soon as the other one is not `visible`, so the box was a HORIZONTAL
    scroll container nobody had asked for — and the palette carousel's entry
    animation, which starts at `translateX(14px)`, widened the scrollable region
    by 8px and flashed a scrollbar for the 240ms of its travel (#392). The
    symptom was one-sided because the reverse animation overflows the start
    edge, which LTR clips without ever scrolling.
    _Rule:_ write both axes whenever one of them is not `visible`. And note that
    `overflow: hidden` is still a scroll container — it paints no bar and
    answers no gesture, but `scrollLeft` still moves it, so a test that probes
    `scrollLeft` proves nothing; read the computed axis instead.

31. **The whole unit workspace starts ten Chromium sessions at once.** On a
    loaded Windows machine the root `yarn test:unit` died before running a
    single test: one browser-mode project's session timed out while Vite was
    still transforming (≈300 s of transform), and the orchestrator reported
    "Failed to connect to the browser session" as an unhandled error. Nothing
    was wrong with the tests; the same run in CI, with less to transform and a
    warm cache, is fine.
    _Rule:_ when the root run dies at start-up, split it: run the happy-dom
    configs through a temporary workspace file placed INSIDE the repo (vite-node
    refuses a workspace file outside its root), then each browser-mode config
    alone. A config that sets `root: './packages/…'` runs from the repo root
    with `--config <path>`; one that does not runs from its package directory.
    `--maxWorkers` alone conflicts with the configured `minThreads`; pass
    `--minWorkers=1` with it. A load-sensitive spec that fails in the full run
    (the benches, `validation-incremental-closure`, an adapter that times out
    fetching a stylesheet) is rerun alone before it is called a regression.

32. **35,000 TS1005 in a generated `.d.ts`, every source file valid.**
    `yarn build` failed in
    `packages/affine/shared/dist/services/editor-setting-service.d.ts`: the
    JSDoc of `edgelessShowGrid` was printed between `z.ZodUnion` and its `<` in
    the `affine:edgeless-text` color type that `GeneralSettingSchema` inherits
    from `NodePropsSchema`. TypeScript 5.8 re-emits that type by reusing the
    node from `affine/model`'s own `.d.ts`, then reads its leading comments at
    the node's offset in the text of the file being emitted; in a CRLF checkout
    that offset (472) landed on the blank before the JSDoc. LF checkouts shift
    the offsets and never collided, so CI stayed green, and the same tree
    built or not depending on line endings and on what `affine/model` emitted.
    _Rule:_ inside a zod `z.object({...})` literal whose inferred type is
    re-emitted elsewhere, explain a property with `//` line comments, never
    `/** */` (guard: `affine/all/src/__tests__/zod-schema-jsdoc.unit.spec.ts`,
    which walks every zod literal of `affine/shared/src` and `affine/model/src`
    and reports offenders as `file:line`).

33. **A minor that broke a 0.43 host twice: at compile time and at render.**
    0.44.0 made `ReadingProfile.frame.label` and `frame.none` required (#428),
    so a host profile of the 0.43 shape (`backgroundRole`, `background`,
    `axis`) stopped compiling, and the reading panel threw on it at render.
    The same release widened `renderBoardSvg(std, board)` to
    `BoardSvgExport | null` (#438), so the 0.43 call `.svg` stopped compiling
    under `strictNullChecks`. Both were withdrawn before publication (#459,
    #464).
    _Rule:_ a type a host implements or calls only widens in a minor: a new
    field is optional and its absence keeps the previous behaviour, a return
    type never gains `null` (a new overload may). Guard each such type with a
    spec that types a literal of the previous shape against the current type
    (`blocks/surface/src/__tests__/reading-frame-wording.unit.spec.ts`,
    `render-board-svg-signature.unit.spec.ts`); `yarn build` typechecks it.

34. **A phone table that never edited, behind a test that said it could.**
    0.49 made the database writable on mobile (ADR 0035 §1, B5) and pinned it
    with `database/block/src/__tests__/mobile-editing.unit.spec.ts`, which
    checks that the source is read-only exactly when the store is. No test
    tapped a cell. Both mobile cells (table, kanban) read
    `const setSelection = this.tableViewLogic.setSelection` and called it
    detached; `setSelection` is a method of `DataViewUILogicBase`, so every
    tap threw on `this.root` and no phone cell ever entered editing, through
    0.54. The unit specs of the cells mounted a fake logic whose
    `setSelection` was an arrow function, which hid it.
    _Rule:_ a "works on mobile" guard drives the gesture on the real logic
    class (`database/engine/src/__tests__/mobile-base-editing.unit.spec.ts` mounts
    the phone table on a `TableSingleView` and taps); never call a logic's
    method detached.

35. **A release published from a version commit that never reached main.**
    0.57.0 went to npm from a local `chore: version packages` commit
    (`gitHead` 5e1a8caa9) that was never pushed; main stayed at 0.56.0 with
    the frame-panel changeset still pending. The next `ci:version` therefore
    bumped 0.56.0 to 0.57.0 again (the commit was titled 0.58.0), and
    `ci:publish`, which skips versions already on the registry, published
    nothing. Fixed by hand to 0.58.0; the 0.58.0 changelog still lists #512,
    which shipped in 0.57.0.
    _Rule:_ push and merge the version commit before `ci:publish`, and
    compare `npm view @formicoidea/labre-core version` with
    `packages/affine/all/package.json` before `ci:version`.

36. **A load that was quadratic twice, and a bench whose ids hid the second.**
    Opening a store asked every block for its parent, and each answer walked
    the tree: quadratic (#507). #508 skipped that walk for the queries that
    cannot hide blocks, so the default query looked fixed while a
    `viewType: 'hidden'` query stayed quadratic; the in-memory parent index
    (ADR 0041) made the walk itself linear. A second cost remained: the
    store copied its whole blocks record once per added block. Every bench
    built its document with the test fixture's auto-increment ids, which V8
    copies on a fast path, so 2000 blocks looked like 300 ms; with string
    ids, as in a real document, they took 1.26 s under the default query and
    7.5 s under a hidden one. With both fixes: 56 ms and 42 ms.
    _Rule:_ a per-block call that walks the tree, or a per-block copy of a
    collection, is quadratic on a load path. Measure a load with real-shaped
    string ids and with the hidden query, because the default one no longer
    exercises the walk (`packages/framework/store/src/__tests__/parent-index.unit.spec.ts`).

37. **Library work left on a host session's disk, and a merge without it.**
    The read-only canvas viewer's follow-up (ADR 0051: the viewer is the
    editor, drawn under a strict Content-Security-Policy) was written from a
    session working on the host, straight in the library's main checkout:
    six commits, never pushed. #653 was merged from the remote branch, so
    main carried a viewer that drew nothing on the host's public pages, and
    the main checkout stayed on a feature branch. The same week a mind map
    builder sat in an unpushed worktree while sibling sessions recorded its
    PR as open.
    _Rule:_ library work happens in a library session, in a worktree of its
    own, and is not done until its PR exists; a host session sends the need
    to a library session instead. Before merging a PR whose work was
    reported elsewhere, compare the local branch with the PR head
    (`git cherry origin/<branch> <branch>`).

38. **A red `ci:local` that never ran a test.**
    On a Windows workstation shared with Docker and two Supabase stacks,
    `yarn test:unit` failed in about 90 s with `Failed to connect to the
    browser session … within the timeout`: Chromium could not start the
    browser projects, and no test ran at all. The same tree passed once the
    load dropped (702 files, 9 174 tests in 21 min). A worktree checked out
    with `core.autocrlf=true` fails `prettier --check` on every file for the
    same kind of reason: the environment, not the change.
    _Rule:_ read the log before believing a red gate: "Tests no tests" with a
    browser-session error is the machine. Create a worktree in LF
    (`git config --worktree core.autocrlf false` before the checkout), and
    run the full unit suite alone, when the machine is quiet.

39. **A runner "lost" near the end of the integration suite, twice read as
    GitHub's infrastructure.** From 2026-11-18 the integration job, normally
    12 minutes, stalled around file 134 of 147 and ended with "The runner has
    received a shutdown signal" or, after about 54 minutes, "The hosted runner
    lost communication with the server": on main, on small unrelated PRs
    (green at the rerun), then on every PR adding specs. Twice it was taken
    for the hosted infrastructure. Memory is the cause we inferred, from a
    measurement on Windows: the suite shares one page (`isolate: false`) and
    that page keeps about 6 MB per test; sampled every 15 s over a full local
    run (1341 tests, at d91150343), the headless Chromium tree grew linearly
    from 0.1 to 8.2 GB, all in the page's renderer, while one long spec alone
    stays under 0.9 GB. With Vite and Vitest beside it, that would exhaust the
    16 GB Linux runner; nobody measured the runner itself.
    `yarn test:integration` now runs two browser sessions
    (`scripts/test-integration.mjs`, `--shard`): at b72177321 (148 files, 1315
    tests), 4.2 GB peak each, 4.55 GB at most for both (the first session's
    renderer outlived its browser by about three minutes on Windows). The leak
    was then found with heap snapshots (2026-11-22): every `TestWorkspace` of
    the session stayed reachable from the page's timer list, through the
    y-protocols `Awareness` interval that only `workspace.dispose()` clears
    and the store's `BlockMetaService` throttle (30 s after a local edit,
    until `store.dispose()`), neither of which `setupEditor`'s cleanup called;
    on a canvas the workspace's surface model also kept the last editor
    mounted on it, through that editor's surface middlewares (a library leak
    for any host keeping its workspace open), and `UIEventDispatcher`'s static
    active slot kept the editor unmounted while active (another, bounded to
    one editor). 30 edgeless mounts kept 30 editors and about 650 KB of JS
    heap each; with the cleanup disposing of the store and the workspace and
    the editor taking its middlewares back, none, and about 75 KB per mount
    with a shape drawn (20 KB on an empty canvas; `editor-teardown.spec.ts`).
    The two sessions stay until a sampled full run shows the flat curve
    ([04-testing.md](contribute/04-testing.md#flaky)).
    _Rule:_ a job that dies without a log near the end of a long shared-page
    run is memory until measured otherwise; measure the browser's memory over
    a full run before calling it infrastructure, and find what holds it in a
    heap snapshot (retainers from the GC roots, ephemeron edges skipped)
    before working around it.

    _Amended 2026-11-24 (#746):_ the 75 KB is what that spec keeps per mount
    when each mount builds its own workspace and the cleanup disposes of the
    store AND the workspace; it is not the cost of a store left in a
    workspace kept open, which #746 read it as. There, a store is reused
    across mounts of one document (`doc.getStore()` is keyed by the
    sub-document), stays alive per distinct document opened (about 85 KB of
    heap each, 20 of 20 alive, with or without `store.dispose()`), and the
    30 s throttle holds nothing pending; the holders are Yjs observers
    `dispose()` leaves attached (`store-retention.spec.ts`, ADR 0057). A
    number measured under one harness describes that harness: say which
    before quoting it as a host's cost.

    _Amended 2026-11-24 (ADR 0057 landed):_ `store.dispose()` now detaches
    what the store and its blocks attached and the workspace forgets the
    store: 0 of 20 disposed stores alive (3 at the first collection, the
    last editors' debounces, none a moment later), 0 of 20 disposed preview
    stores, about 11 KB of heap per document opened, edited and closed (69-80
    KB before), the document's own Yjs content among it. One holder the
    ADR's reading missed sat outside the store package: the surface model's
    `elements` observer, detached only when the surface was DELETED, which a
    release never does. _Rule:_ a release must reach every observer attached
    on the store's behalf, whichever package attached it; count them before
    and after with a guard (`store-release.unit.spec.ts`,
    `surface-release.unit.spec.ts`), never infer them from one file.

    _Amended 2026-11-25 (second review of ADR 0057):_ three things the
    first landing got wrong. Per-store proxies told their own writes from a
    sibling's by the transaction origin, which Yjs keeps from the OUTER
    transaction: nested writes inside `store.transact` never reached the
    other store (the shared proxy of the base is back, released per
    listener). Writes after an `await` started throwing on a closed
    document, and nothing could ask (`store.disposed` now). And the store
    of a linked document stayed alive through a NOTE's render effect: the
    card, connected during the note's update, read the linked document's
    `root.children` synchronously, so the note's effect depended on it; a
    heap snapshot (ephemeron edges skipped) named the effect in one run.
    _Rule:_ before calling a design safe for "two stores on one document",
    write the divergence cases as tests (inside a transaction, both writers
    in one transaction, undo, remote interleaved); and an imperative render
    called from a lifecycle hook runs `untracked`, or whoever is rendering
    around it inherits its dependencies.

40. **A focus ring "2px" that read 1.71429px on the workstation.**
    `database-toolbar-keyboard.spec.ts` asserted the computed
    `outline-width` of the database toolbar's ring as `'2px'`: green
    headless and in CI, red in a headed run on a Windows screen scaled to
    175 %, where Chromium 156 computes border and outline widths snapped
    down to whole device pixels (2 × 1.75 = 3.5, floored to 3, read back as
    1.71429px). Playwright's emulated `deviceScaleFactor` does not snap
    (1.25, 1.333, 1.5 and 1.75 all read `2px`), so no headless run shows it.
    _Rule:_ compare a computed border or outline width with
    `drawnLineWidth(declared)` (`__tests__/utils/focus-ring.ts`), never
    with the declared literal.

41. **A conversion that quietly closed its discussions.** Every view change on
    the canvas is a delete and a create, and eleven sites each carried their
    own half of what a block's place is made of: some the layer, some the
    connectors, none the comments. The missing comment did not only vanish: the
    next opening found the thread on no block and resolved it. A frame, for its
    part, adopts any block added over it, so a block converted in a group ended
    up in two containers. _Rule:_ what replaces a canvas model goes through
    `replaceCanvasBlock` (`@labre/affine-block-surface`), and the table of
    `canvas-layers-derived.spec.ts` asks every conversion in every container,
    in a real editor, because unit stubs adopt nothing.
