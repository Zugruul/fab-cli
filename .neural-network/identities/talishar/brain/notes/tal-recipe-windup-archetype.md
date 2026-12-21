---
tags: [talishar, recipe, windup, archetype, dual-mode]
paths: []
strength: 1
source: "third_party/talishar/Classes/CardObjects/HVYCards.php; third_party/talishar/Classes/CardObjects/OMNCards.php; Talishar/Talishar#1369"
graduated: false
created: 2026-07-18
---

The **windup** archetype is the recipe for an instant-or-attack "duality" card whose two play modes
share one implementation instead of two separate `Card` subclasses. Confirmed by direct code study
of `third_party/talishar/Classes/CardObjects/HVYCards.php` lines 1–57 (the archetype's home) and its
real consumers in `OMNCards.php` (e.g. `nebula_duality`, one of several duality base classes there).

**Shape**: a plain (non-`Card`-extending) helper class, `windup`, constructed with the card ID and
the controller, and held in the `archetype` property on the card's own base class
([upstream](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/Classes/CardObjects/HVYCards.php#L3)). The helper answers the dual-mode questions for
the card:

- **Which ability types exist** (`GetAbilityTypes`): both an instant and an attack action. This is the
  archetype's core signal.
- **Can it be used as an instant** (`CanActivateAsInstant`): only from the hand.
- **Does it go on the combat chain** (`GoesOnCombatChain`): yes when the player chose the attack mode,
  and also in the block phase when no layer is pending.
- **What does it cost** (`CardCost`): nothing for the instant mode from hand, otherwise 3.
- **Which mode does the player want** (`AddPrePitchDecisionQueue`): two buttons, ability or attack,
  shown before the player pitches, so before the card commits to a mode.

A real consumer is `nebula_duality` in `OMNCards.php`, the base class behind the red, yellow and blue
versions ([upstream](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/Classes/CardObjects/OMNCards.php#L207)). It makes a `windup` object in its constructor. Its own ability is
to deal arcane damage to a target. For the ability names and the instant question, it asks the
`windup` object.

The pattern: the card's own class implements its unique effect (`PlayAbility`/`ProcessAbility`)
directly, but **delegates every generic dual-mode hook** (`GetAbilityNames`,
`CanActivateAsInstant`, and friends) to its `archetype`, a shared `windup` instance — so the
"is this card an instant or an attack right now" logic lives in exactly one place
(`HVYCards.php`) even though dozens of duality cards across many sets (`AHACards.php`,
`IARCards.php`, `MPWCards.php`, `OMNCards.php`, `PENCards.php` all make a
`windup`) use it.

Second real worked example beyond `nebula_duality`: `Talishar/Talishar#1369` ("feat: implement
Voltbound Duality (OMN077/078/079)") combines this archetype with the same modal choose-1 pattern
used by Astral Strike — see [[tal-recipe-modal-choose1]].
