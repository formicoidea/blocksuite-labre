/**
 * The iframe sandbox policy of every embed block, in one place.
 *
 * Every `<iframe>` this package renders points at a third party, so every one
 * of them is sandboxed, except the page a host names for the html block. The
 * values below are the only levels there are; see
 * `docs/adr/0028-iframe-sandbox-policy.md` for why.
 *
 * These constants used to live inside `embed-iframe-block/`, out of reach of
 * the sibling blocks of the same package — which is how the dedicated
 * YouTube / Figma / Loom players were shipped with no sandbox at all until
 * issue #389. The policy belongs to the package, not to one block.
 */

/**
 * Sandbox granted to an embed served by a known provider (spotify, miro, …)
 * through `EmbedIframeConfig`. A provider may widen it through its own
 * `sandbox` option.
 */
export const TRUSTED_SANDBOX =
  'allow-same-origin allow-scripts allow-forms allow-presentation';

// Two levels live with the shared frame that applies them, below this package
// (ADR 0048): the page a host names, and an arbitrary url.
export {
  HOST_PAGE_SANDBOX,
  UNTRUSTED_SANDBOX,
} from '@labre/affine-components/html-frame';

/**
 * Sandbox granted to the dedicated third-party players whose `src` is built
 * from a fixed, hard-coded origin (`www.youtube.com`, `www.figma.com`,
 * `www.loom.com`): they never go through `EmbedIframeConfig`, so this is the
 * only place their policy is written.
 *
 * `allow-same-origin` is not negotiable: without it the YouTube player fails
 * to start (`Cache storage is disabled because the context is sandboxed`) and
 * paints a black frame. It is safe here precisely because the origin is fixed
 * and cross-origin to the host — the frame keeps its own origin and cannot
 * reach the host document.
 *
 * It is `TRUSTED_SANDBOX` minus `allow-forms`: none of these three players has
 * a form to submit, so the capability is not granted.
 */
export const PROVIDER_PLAYER_SANDBOX =
  'allow-same-origin allow-scripts allow-presentation';

/**
 * Referrer policy of a dedicated player whose provider refuses to play without
 * a Referer: YouTube, today the only one (ADR 0028, amendment of 2026-12-15).
 *
 * The library never overrides the host's `Referrer-Policy`, except where a
 * provider refuses to work without a Referer. YouTube does: under a hardened
 * host (`Referrer-Policy: same-origin` or `no-referrer`) its player request
 * carries no Referer, and it answers "Error 153, video player configuration
 * error". Its Required Minimum Functionality terms require a Referer and
 * recommend this exact value
 * (https://developers.google.com/youtube/terms/required-minimum-functionality).
 * Issue #873, reproduced in a browser; upstream AFFiNE fixed the YouTube frame
 * alone (toeverything/AFFiNE#16094).
 *
 * `strict-origin-when-cross-origin` sends the origin, never the path, so no
 * document id leaves the host; it is also the browser default, so a host that
 * sets no policy sees no change. The Loom and Figma players and the named
 * providers of `embed-iframe-block` deliberately set none and inherit the
 * host's policy: never more than the host allows, the browser default when the
 * host sets none. A frame takes this value only on evidence that its provider
 * breaks without a Referer. (The generic provider's own
 * `no-referrer-when-downgrade` is decided apart, #877.)
 */
export const PROVIDER_PLAYER_REFERRER_POLICY =
  'strict-origin-when-cross-origin';
