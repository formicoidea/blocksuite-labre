# ADR 0028 — Every embedded iframe is sandboxed, at one of three levels

- Status: **accepted** (2026-09-23)
- Deciders: Mathieu Jolly
- Milestone: issue #389 (branch `fix/389-embed-provider-sandbox`), after
  issue #376 which hardened the generic block alone
- Related ADRs: none. This is the first ADR on the iframe surface; until now
  the policy existed only in a consumed changeset and in two `CHANGELOG.md`
  entries.

## The question

The editor renders third-party pages inside `<iframe>`: a YouTube video, a
Figma board, a Loom recording, a Spotify player, an arbitrary url pasted by
the reader, a snippet of html stored in the document. Each of those frames
runs code we did not write, inside a document that holds the reader's work.

The library ships **no Content-Security-Policy** — a CSP is the host's
business, not the library's — so the `sandbox` attribute is the only control
there is. There is no defence in depth behind it.

Issue #376 (2026-09) sandboxed the generic `affine:embed-iframe` block and
stopped there, on the assumption that it was the whole surface. It was not:
`affine:embed-youtube`, `affine:embed-figma` and `affine:embed-loom` predate
it, build their `src` themselves, and hard-code their attributes in their own
Lit template. They shipped with no `sandbox` at all for a year. That is issue
#389.

The reason the omission was possible is structural: `TRUSTED_SANDBOX` and
`UNTRUSTED_SANDBOX` lived in `embed-iframe-block/consts.ts` and were not
re-exported, so the policy was not reachable from the sibling blocks of the
very same package.

## Decision

1. **Every `<iframe>` rendered by `@labre/affine-block-embed` carries a
   non-empty `sandbox`.** No exception, no "this one is a known good
   provider". A new embed block is not done until its frame has one.

2. **The policy lives in one module of the package**,
   `packages/affine/blocks/embed/src/common/iframe-sandbox.ts`, re-exported
   from the package `index.ts`. It is not owned by any one block. There are
   exactly three levels for third parties, and adding one is an amendment to
   this ADR. [ADR 0047](0047-html-block-frame-served-by-the-host.md) adds a fourth,
   `HOST_PAGE_SANDBOX` (`allow-same-origin allow-scripts`), for the host's own page
   only:

   | constant                  | value                                                            | granted to                                                                               |
   | ------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
   | `TRUSTED_SANDBOX`         | `allow-same-origin allow-scripts allow-forms allow-presentation` | an embed matched to a named `EmbedIframeConfig` provider (spotify, miro, google-docs, …) |
   | `UNTRUSTED_SANDBOX`       | `allow-scripts`                                                  | an arbitrary url: the `generic` provider, or no provider at all                          |
   | `PROVIDER_PLAYER_SANDBOX` | `allow-same-origin allow-scripts allow-presentation`             | the dedicated youtube / figma / loom players, whose origin is hard-coded                 |

3. **`allow-same-origin` is granted only where the origin is fixed.** For the
   three dedicated players the `src` is built on a literal
   (`https://www.youtube.com/embed/…`, `https://www.figma.com/embed?…`,
   `https://www.loom.com/embed/…`), so the frame is always cross-origin to the
   host: it keeps its own origin and cannot reach the host document. For an
   arbitrary url we cannot say that, so `UNTRUSTED_SANDBOX` withholds it and
   the frame runs on an opaque origin.

   It is also not optional for a player: measured in Chromium with network,
   a YouTube frame without `allow-same-origin` fails with
   `Cache storage is disabled because the context is sandboxed` and paints a
   black rectangle. A sandbox that breaks the feature is a sandbox that gets
   removed, so the level that works is the level we ship.

4. **`PROVIDER_PLAYER_SANDBOX` is `TRUSTED_SANDBOX` minus `allow-forms`.**
   None of the three players has a form to submit, so the capability is not
   granted. It is the value the upstream AFFiNE editor ships for these same
   three blocks.

5. **A provider may widen its own sandbox, through one seam only**:
   `sandbox?: string` on `EmbedIframeConfig`
   (`packages/affine/shared/src/services/embed-iframe/embed-iframe-config.ts`).
   It applies to the generic block. The three dedicated players have no such
   seam and are not given one: they are not configuration, they are three
   named platforms.

6. **Labre's two divergences from upstream on this surface are kept**, and
   must not be "realigned" by a later cherry-pick:

   - an embed whose matched config name is unknown falls back to
     `UNTRUSTED_SANDBOX`, where upstream falls back to the trusted one;
   - `isSafeEmbedUrl` refuses a non-`http(s)` url before it ever reaches
     `src`; upstream has no such guard.

7. **Out of scope, deliberately**: the attachment block's PDF preview
   (`packages/affine/blocks/attachment/src/embed.ts`) renders a local blob
   url, and the adapter panel (`fragments/adapter-panel`) is a developer tool
   whose frame already runs without `allow-scripts`. Neither shows
   third-party content.

## Consequences

- The three players are now sandboxed. The value was verified in a browser
  with network for YouTube; Figma and Loom inherit the value upstream has
  shipped for them for years, and the release recipe opens all three.
- Nothing persisted changes. `videoId` and `url` are untouched; a document
  written before this ADR opens and paints identically.
- The guard that enforces point 1 is a test, not a review habit:
  `src/__tests__/embed-provider-sandbox.unit.spec.ts` sweeps every Lit
  template of the package and fails, naming `file:line`, on any `<iframe>`
  without a sandbox. It is red on the code that shipped #389.
- Remaining gap, acknowledged: the `allow` attribute lists of the three
  players still grant `accelerometer` and `gyroscope`, which upstream has
  dropped, and Figma uses the legacy `allowfullscreen` attribute rather than
  `allow="fullscreen"`. Tightening them is a behaviour change on the frame's
  feature policy, not a sandbox one, and is a separate arbitration.
- Remaining gap, host-side: there is still no CSP anywhere. The `sandbox` is
  the single control. A `frame-src` allow-list belongs to labreapp.

## Amendments

### 2026-11-04: the pdf frame is locked by the type of its url

Point 7 left the attachment's pdf preview out of this policy. It has no sandbox,
because a sandbox stops the browser's pdf plugin, and it loads a `blob:` url,
which has the origin of the app. That was only safe while the url held a pdf,
and the url's type came from `type`, a prop any collaborator writes. A url also
outlives the prop: written `text/html` then `application/pdf` with `embed: true`,
the block loaded the url made for the first value and ran the file on the app's
origin, with no click, in Chromium, Firefox and WebKit (measured on the
playground). `credentialless` is no lock: in Chromium the frame could not read
its own `localStorage` but read `window.parent.localStorage`; the other two
ignore the attribute.

An attachment's url now carries a type from a list of what is inert
(`attachmentBlobType`, `blocks/attachment/src/blob-type.ts`), otherwise
`application/octet-stream`. A list of what is inert, because every `+xml` subtype
is a document to a browser. The rule holds where the url is made, so a url that
outlives its prop is still inert. `open()` hands over a file outside that list
instead of navigating to it. An image block keeps its own type: `image/svg+xml`
is what paints an `<img>`, and no script runs there (measured in the three
browsers). Held by `blob-type.unit.spec.ts` and
`integration-test/.../page/attachment-blob-type.spec.ts`.

### 2026-12-15: the YouTube player sets its referrer policy

The dedicated YouTube player set no `referrerpolicy`, so it inherited the host
page's. Under a hardened host (`Referrer-Policy: same-origin` or `no-referrer`,
the default of Labre's other apps) the player request carried no Referer, and
YouTube answered "Error 153, video player configuration error" (issue #873,
reproduced in a browser; the same frame plays once it sends its origin).
YouTube's Required Minimum Functionality terms require a Referer and recommend
`strict-origin-when-cross-origin`. Upstream AFFiNE fixed the YouTube frame
alone (toeverything/AFFiNE#16094).

The principle: the library never overrides the host's `Referrer-Policy`,
except where a provider refuses to work without a Referer, on evidence (here
the RMF terms and the reproduced Error 153). Forcing a policy on a frame that
does not need it would tell that third party the host's origin even when the
host chose `no-referrer`.

So `PROVIDER_PLAYER_REFERRER_POLICY = 'strict-origin-when-cross-origin'` lives
beside `PROVIDER_PLAYER_SANDBOX` in `blocks/embed/src/common/iframe-sandbox.ts`
and the YouTube player alone carries it. It sends the origin, never the path,
so no document id reaches the provider; it is the browser default, so a host
that sets no policy sees no change. The Loom and Figma players set none and
follow the host's policy: never more than the host allows, the browser default
when the host sets none. A player joins YouTube only on the same kind of
evidence. Held by `embed-provider-sandbox.unit.spec.ts`: the rendered YouTube
player carries the value, the Loom and Figma players carry none, and every
`<iframe>` of the package sets no referrer policy or exactly this one (the
embed-iframe block forwards its provider config's option).

Deliberately left out: the generic provider of `embed-iframe-block` keeps the
`no-referrer-when-downgrade` it sets today (`configs/providers/generic.ts`),
which sends the full url of the host page. That is a privacy question of its
own, decided apart from this fix. The attachment pdf frame and the html frame
are unchanged.

### 2026-12-15: the generic provider follows the host's referrer policy

Decided by the product owner on issue #877, after the amendment above left the
question open. The generic provider of `embed-iframe-block` (any https url a
reader embeds) set `referrerpolicy: 'no-referrer-when-downgrade'`. That policy
sends the full url of the host page, path and query, to the embedded site: in
Labre the workspace and document ids. Being set on the frame, it also overrode
a stricter `Referrer-Policy` of the host. A library default respects privacy,
and an arbitrary site is the least trusted frame there is.

Under the principle of the amendment above (no override of the host's policy
without a provider that refuses to work otherwise), `configs/providers/generic.ts`
now sets no `referrerpolicy` at all. The frame inherits the host's policy,
like the named providers (spotify, miro, google docs, google drive,
excalidraw): never more than the host allows, and on a host that sets none the
browser default (`strict-origin-when-cross-origin`) already sends the origin
alone. Forcing that value instead would tell an arbitrary site the host's
origin even when the host chose `no-referrer`, with no evidence any site needs
it. A host that wants a policy on these frames overrides the `generic` config
through `EmbedIframeConfigIdentifier('generic')` (`di.override`), which keeps
the untrusted sandbox bound to that name.

Held by `embed-iframe-sandbox.unit.spec.ts`: every registered
`EmbedIframeConfig` sets no referrer policy or one that never sends the path
cross-origin (`no-referrer`, `same-origin`, `origin`, `strict-origin`,
`strict-origin-when-cross-origin`), and a generic embed renders with no
`referrerpolicy` attribute.
