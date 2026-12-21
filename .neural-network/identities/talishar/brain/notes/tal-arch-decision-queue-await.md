---
tags: [talishar, architecture, decision-queue, await]
paths: []
strength: 1
source: "third_party/talishar/CardLogic.php; third_party/talishar/DecisionQueue/AwaitEffects.php; third_party/talishar/Search.php; third_party/talishar/MZLogic.php; third_party/talishar/New Developer Guide.md"
graduated: false
created: 2026-07-18
---

A large share of engine logic is driven by the **Decision Queue** (DQ): a queue of operations that
run as soon as they can, pending player input. Primitives in `third_party/talishar/CardLogic.php`:
`AddDecisionQueue()` (line 286; its optional fifth argument asks for an undo checkpoint),
`AddLayer()` (line 269), `ProcessDecisionQueue()` (line 333 —
stashes the current turn phase into `$dqState`, calls `ContinueDecisionQueue()` to advance).

**The #1 gotcha: DQs are asynchronous.** A block of DQ calls followed by regular PHP code runs the
regular code *first* — all queued DQs execute afterward. Code that must run after a DQ needs to be
inside another DQ command; historically this meant extending `SPECIFICCARD`, now more commonly
achieved by routing through a last-step `Await` into a card's `SpecificLogic()` hook (see
[[tal-recipe-base-card]]).

**`Await`** (`third_party/talishar/DecisionQueue/AwaitEffects.php`) wraps DQs to remove the pain of
manually tracking `$lastResult`, using a global `$dqVars` associative array for named variables
instead. The caller gives the player and a function name. Optional arguments set the name to store
the result under, the name to read the previous result from, whether a failed step skips this one,
whether this is the last step, and whether to go to the front of the queue
([definition](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/DecisionQueue/AwaitEffects.php#L16)). The name is that of an `AwaitEffects.php`
function (suffixed `Await` by convention, e.g. `"DeckTopCards"` calls `DeckTopCardsAwait`) or, if it
matches a `cardID`, the call goes to that card object's `SpecificLogic()` — replacing the old
`SPECIFICCARD` pattern. The last step of a sequence clears `$dqVars`.

Key DQ verbs: `MULTIZONEINDICES` (search a zone, get a MultiZone Index list — implemented by
`SearchMultizone()`/`MultiZoneIndices()` in `Search.php`/`MZLogic.php`, see
[[tal-arch-multizone-targeting]]), `(MAY)CHOOSEMULTIZONE`
(present a choice from that list), `SETDQCONTEXT` (UI helper text for the pending decision),
`MZREMOVE` (remove+return a card from its zone, does NOT move it to graveyard),
`SETLAYERTARGET`, `ELSE` (conditional branch on a prior PASS), `BUTTONINPUT` (present button
choices — paired with `SHOWMODES` for modal UI, see [[tal-recipe-modal-choose1]]),
`PASSPARAMETER`.

For "choose 1 of N" modal effects specifically, the established pattern combines a `BUTTONINPUT` DQ
with a last-step `Await` and a `TRIGGER` layer so the chosen effect resolves through
`ProcessTrigger()` rather than directly inside `SpecificLogic()` — full recipe in
[[tal-recipe-modal-choose1]]. DQ/Await sequences frequently push a `TRIGGER` layer
(with `AddLayer()`) — see [[tal-arch-layer-stack-combatchain]]
for how the layer stack consumes it.
