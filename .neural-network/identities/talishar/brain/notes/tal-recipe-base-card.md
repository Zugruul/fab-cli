---
tags: [talishar, recipe, card-implementation]
paths: []
strength: 1
source: "Talishar/Talishar#1370; third_party/talishar/Classes/CardObjects/OMNCards.php; third_party/talishar/Classes/Card.php"
graduated: false
created: 2026-07-18
entities: [card:astral-strike]
---

Full worked example of a card that combines the ClassState-gated modal pattern, the
`TRIGGER`-layer indirection, and suffixed `CurrentTurnEffect`s: Astral Strike, from
`Talishar/Talishar#1370`. Read the code upstream: [`astral_strike_red`](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/Classes/CardObjects/OMNCards.php#L760), in
`third_party/talishar/Classes/CardObjects/OMNCards.php`. In our own words, it works like this:

- **On play** (`PlayAbility`): the class reads the ClassState counter. At zero, nothing happens.
  Above zero, it queues the helper text, the three buttons and the mode display, then an `Await`
  that is marked as the last one and points at the card itself.
- **After the choice** (`SpecificLogic`): the class puts a `TRIGGER` layer on the stack and gives it
  the chosen mode. It does not apply the mode there.
- **When the layer resolves** (`ProcessTrigger`): one mode draws a card. The two other modes each
  register a current-turn effect, with the card ID plus a suffix that names the mode.
- **During combat** (`CombatEffectActive`, `EffectPowerModifier`): the first hook accepts both
  suffixes. The second gives +2 power for the power suffix and nothing for the other.
- **Go again** (`CurrentEffectGrantsGoAgain`): this hook answers yes only for the go-again suffix.

How the parts connect:

- The gate comes first: no counter, no modal. See [[tal-recipe-classstate-counter]].
- [[tal-recipe-modal-choose1]] explains why the queue steps, the `Await` and the layer go together.
- DQs are asynchronous ([[tal-arch-decision-queue-await]]). So the chosen button is not known inside
  `PlayAbility()`. `SpecificLogic()` is the first place that can read it.
- A layer keeps the stack order. The effect resolves in `ProcessTrigger()`, not inline.
- [[tal-recipe-currentturneffect-suffix]] has the details of the suffixes.
- The combat hooks feed `CombatChain.php`'s `LinkBasePower()`
  (see [[tal-arch-layer-stack-combatchain]]).

`Talishar/Talishar#1370`'s diff touches exactly this new class plus the three ClassState-dance
files ([[tal-recipe-classstate-counter]]) and `third_party/talishar/CLAUDE.md` — nothing else, a
useful sanity check for how contained a well-scoped card PR should be.
