---
tags: [talishar, classstate, recipe, per-turn-counter]
paths: []
strength: 1
source: "third_party/talishar/Constants.php; third_party/talishar/MenuFiles/StartHelper.php; third_party/talishar/AuraAbilities.php; Talishar/Talishar#1370"
graduated: false
created: 2026-07-18
entities: [card:lightning-flow, card:might, card:vigor]
---

**How to add a new ClassState per-turn counter — exactly three files, in this order:**

1. **`third_party/talishar/Constants.php`** — declare the counter as the next sequential global
   index constant right after the current highest index (e.g. `$CS_NumLightningFlowDestroyed`
   got number 116, immediately after the prior max). Then, inside `ResetMainClassState()`
   (~line 673), add the new variable to that function's long global declaration list
   AND set its slot to zero in the function body.
   Both edits are in the same file/function.
2. **`third_party/talishar/MenuFiles/StartHelper.php`** — `initializePlayerState()` `fwrite()`s the
   game's starting ClassState line as one long space-joined string of literal `0`s (currently
   around line 45; grep the file for `//Class State` since the exact line shifts as constants get
   added). Adding a constant means appending exactly one more literal `0` to that string — this is
   a *positional* format, so `ParseGamestate.php`'s unpacking breaks if the zero count doesn't match
   the constant count in Constants.php.
3. **The trigger call site** — wherever the tracked game event actually fires, call
   `IncrementClassState()` with the player and the new constant (optionally with an amount). This file
   varies per counter; it is NOT one of the two files above. `third_party/talishar/AuraAbilities.php`
   is the real call site for the two worked examples below, but for a non-aura-related counter it
   could be `CardLogic.php`, `CombatChain.php`, `CharacterAbilities.php`, etc. — find it by tracing
   the actual rules event.

**Two independently-verified real examples, both aura-destruction counters incremented in
`third_party/talishar/AuraAbilities.php`:**

- `$CS_NumLightningFlowDestroyed` (Constants.php, number 116) — added by `Talishar/Talishar#1370` ("Add
  `$CS_NumLightningFlowDestroyed` ClassState variable") to gate Astral Strike's modal. Incremented
  in `AuraAbilities.php`'s `DestroyAura()` when the destroyed aura is `lightning_flow`.
- `$CS_NumMightDestroyed` and `$CS_NumVigorDestroyed` (Constants.php, numbers 72 and 71, both declared
  together, confirming counters get added in small batches, not always one-at-a-time) — incremented
  directly in `AuraAbilities.php`'s code for auras that destroy
  themselves ([upstream](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/AuraAbilities.php#L720)). Might gives a power effect to the turn player.
  Vigor gives that player one resource. In both cases the code destroys the aura by its unique ID,
  and right after that adds one to the matching counter.

  Both examples confirm the pattern: destroy or consume the aura first, call `IncrementClassState()`
  immediately after, in the same branch.

**Reading the counter afterward** (a 4th step that touches NO new files):
compare the result of `GetClassState()` with zero. The call routes through
`third_party/talishar/CardGetters.php` line 120's `GetPlayerClassState()`, the shared
accessor both getter and setter paths use, returning whichever of
`$mainClassState`/`$defClassState`/`$myClassState`/`$theirClassState` applies to the current
gamestate view. `third_party/talishar/Classes/ClassState.php` wraps common named counters
(`NumBoosted()`, `DamageTaken()`, etc.) as convenience getters over the same array — only touch it
if you want a named accessor instead of calling `GetClassState()` directly.

`Talishar/Talishar#1370`'s diff touches exactly the three files above plus the new card class
itself and `third_party/talishar/CLAUDE.md` (documenting the pattern) — confirming the dance really
is scoped to those three plus the call site, nothing more.

See [[tal-arch-classstate]] for the architectural "why" (per-turn counters checked by threshold),
[[tal-recipe-base-card]] for how `GetClassState()` gates a card's `PlayAbility()`, and
[[tal-recipe-combat-modifiers]] for a different family of per-attack (not per-turn) state.
