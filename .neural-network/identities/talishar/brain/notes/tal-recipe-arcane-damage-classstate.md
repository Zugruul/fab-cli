---
tags: [talishar, classstate, arcane, recipe, damage-type]
paths: []
entities: [card:aether-dart]
strength: 1
source: "third_party/talishar/Constants.php; third_party/talishar/GameLogic.php; third_party/talishar/CoreLogic.php; third_party/talishar/CardDictionaries/ArcaneRising/ARCWizard.php; third_party/talishar/CardDictionaries/Uprising/UPRWizard.php"
graduated: false
created: 2026-07-19
---

**Arcane damage is tracked by a DIFFERENT ClassState counter than generic combat damage, and its
increment site is not the card's own class — it's the shared `DealArcane()` resolution pipeline.**
Confirmed by direct code study while dossiering Aether Dart (TAL-024).

**The dealing side, minimal shape** — a card that deals direct arcane damage (no attack step, no
combat chain) is one call in the set's shared dictionary file, not its own `PlayAbility()`. For the
three Aether Darts, the set file picks the amount from the pitch colour (red 3, yellow 2, blue 1). It
then calls `DealArcane()` with that amount and the target
([upstream](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/CardDictionaries/Uprising/UPRWizard.php#L106), in
`third_party/talishar/CardDictionaries/Uprising/UPRWizard.php`).

`DealArcane()` ([definition](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/CardDictionaries/ArcaneRising/ARCWizard.php#L221), in
`third_party/talishar/CardDictionaries/ArcaneRising/ARCWizard.php` — its canonical home is the Arcane
Rising set file even though every wizard-class set calls it) queues a
target-selection/damage-prevention decision-queue chain. Its arguments also cover the source, the
damage type, optional ("may") damage and whether to skip hit effects. The chain ends in the
`ARCANEHITEFFECT` step of `third_party/talishar/GameLogic.php`
([upstream](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/GameLogic.php#L1708)). When damage was dealt, that step runs the arcane hit effects.
Then it adds the damage to the dealing player's counter.

**This is the concrete increment site for `$CS_ArcaneDamageDealt` (`third_party/talishar/Constants.php` line 361,
number 57)** — it is NOT incremented inside the card's own class, and it is NOT the same counter as
`$CS_DamageDealt` (a separate constant used for non-combat, non-arcane damage — see
`CoreLogic.php`'s `FinalizeDamage()`, which looks at the damage type
to decide which of `$CS_ArcaneDamageTaken`/`$CS_DamageDealt`/`$CS_PowDamageDealt` to touch). Three
distinct arcane-specific counters exist side by side, each answering a different question:

- `$CS_ArcaneDamageDealt` (57) — "how much arcane damage has THIS player dealt this turn" —
  incremented in the `ARCANEHITEFFECT` DQ case above. Read by e.g.
  `third_party/talishar/CardLogic.php` line 2281, which creates a Runechant only when the counter is
  above zero.
- `$CS_ArcaneDamageTaken` (19) — "how much arcane damage has THIS player received this turn" —
  set inside `CoreLogic.php`'s `FinalizeDamage()` for
  arcane damage only, a different function from the increment above.
- `$CS_ArcaneDamageDealtToOpponent` (113) — opponent-scoped variant, incremented in the same
  `FinalizeDamage()` only for arcane damage that comes from the other player.

All three still follow the generic per-turn-counter shape documented in
[[tal-recipe-classstate-counter]] (declared in `Constants.php`, zeroed in `ResetMainClassState()`,
read via `GetClassState()`) — what's genuinely new here, not covered by that note or
[[tal-arch-classstate]], is that **damage-type ("ARCANE" vs "COMBAT" vs other) determines which
ClassState family gets touched, and the dealing-side counter's real increment site lives inside the
shared `DealArcane()`/`ARCANEHITEFFECT` machinery, not inside any individual card's class** — so a
future arcane-damage card implementation should call `DealArcane()` and trust the counter to update
itself, rather than trying to increment `$CS_ArcaneDamageDealt` directly.

See [[tal-arch-classstate]] for the ClassState array mechanism generally, and
[[tal-recipe-classstate-counter]] for the 3-file declaration dance every new ClassState constant
(arcane-specific or not) must follow.
