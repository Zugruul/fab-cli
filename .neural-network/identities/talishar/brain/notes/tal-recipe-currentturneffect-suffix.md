---
tags: [talishar, recipe, currentturneffect]
paths: []
strength: 1
source: "third_party/talishar/CLAUDE.md; Talishar/Talishar#1370; third_party/talishar/Classes/CardObjects/OMNCards.php"
graduated: false
created: 2026-07-18
entities: [card:astral-strike]
---

One card can register **multiple independently-tracked continuous combat effects** without
separate classes. It adds a suffix to its own `cardID` when it calls `AddCurrentTurnEffect()`. Astral
Strike has two: one for the mode that adds power and one for the mode that gives go again
([upstream](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/Classes/CardObjects/OMNCards.php#L760), in `third_party/talishar/Classes/CardObjects/OMNCards.php`).

The combat hooks get the suffix as their first parameter. `CombatEffectActive` accepts both suffixes.
`EffectPowerModifier` gives 2 power for the first suffix and none for the second.

This is how a single modal card (Astral Strike, see [[tal-recipe-modal-choose1]]) can grant one of
two *different* continuous effects depending on player choice, from one `Card` subclass, without
needing per-mode subclasses — the suffix string is effectively a mode discriminator carried through
the layer-continuous-effect machinery described in [[tal-arch-layer-stack-combatchain]].

Contrast with [[tal-recipe-combat-modifiers]], which catalogues cards that DON'T need suffixing
because they only ever register one continuous effect at a time.
