# ADR 0072 · What a change entails is in its undo step

Proposed 2026-12-30. No stored format changes.

## Context

Some writes follow from another one and wait for its author to finish. A frame
adopts a new canvas element once its groups and its connectors' paths are
known. A connector stores its label box once it is routed. Both ran in a
microtask of their own. By then the tool had closed its step with
`captureSync()`, the 500 ms capture window could be over, or another gesture
had started, in the same tick, a step the adoption then fell into: undoing the
second gesture took the first one's element out of its frame.

Adopting inside the transaction that creates the element is too early: a group
is created after its members, a connector is not routed yet, and the placement
of a catalogue artefact moves it after its creation.

## Decision

The end of a gesture is `captureSync()`. The store runs there what the gesture
entails, before it closes the step.

1. `Store.beforeCapture(work)`, called when a change is notified, runs `work`
   at the end of the tick, or in the next `captureSync()` if it comes first.
   Works run in the order they were asked for, and one that throws stops no
   other. They join the step of the change however long they take. When the
   change is in no step (a peer's, an untracked one) they are ordinary writes.
2. `Store.captureOnce(write)` makes `write` one step, whatever `captureSync()`
   it calls. The placement of a catalogue artefact uses it: the command closes
   its own step before the artefact has been moved.
   One exception, `Store.captureApart(write)`: a step of its own inside another
   one, which it cuts in two. A deletion told to the host uses it, since the
   host may take that deletion back alone (ADR 0071).
3. `work` checks for itself that the store may still be written.

Do not write what a change entails from a bare `queueMicrotask`.

## Consequences

- `captureSync()` may write. It is a gesture's boundary, never called from an
  observer.
- The three methods are additions to the public API of `Store`.
