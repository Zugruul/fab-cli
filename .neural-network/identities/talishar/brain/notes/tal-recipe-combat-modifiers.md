---
tags: [talishar, recipe, combat-modifier, effectpowermodifier]
paths: []
strength: 1
source: "third_party/talishar/Classes/CardObjects/AACCards.php; third_party/talishar/Classes/CardObjects/OMNCards.php"
graduated: false
created: 2026-07-18
---

`CombatEffectActive`/`EffectPowerModifier` (see [[tal-arch-layer-stack-combatchain]] for the
resolution mechanism they feed) are implemented in several distinct real shapes across the
codebase, confirmed by direct code study of `third_party/talishar/Classes/CardObjects/*.php` — not
just the one BUFF/GOAGAIN pattern already covered by [[tal-recipe-base-card]]:

1. **Flat modifier, mode-gated, non-persistent** (Astral Strike's `astral_strike_red`, see
   [[tal-recipe-base-card]]/[[tal-recipe-currentturneffect-suffix]]): `EffectPowerModifier`
   gives 2 power for one suffix and none for the other; `IsCombatEffectPersistent` is not
   overridden, so the effect disappears once its chain link closes.

2. **Flat modifier, always active, persistent** (`nights_embrace_blue`,
   `third_party/talishar/Classes/CardObjects/AACCards.php`): overrides `IsCombatEffectPersistent` to say yes, so the
   effect survives past its originating chain link. It gates `CombatEffectActive` on the game state,
   not on an internal mode flag: the effect applies only while the attack on the chain has stealth.
   The bonus is always 1 power ([upstream](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/Classes/CardObjects/AACCards.php#L209)).

3. **Flat negative modifier, always active** (`FRAGMENT`,
   `third_party/talishar/Classes/CardObjects/OMNCards.php`) — a
   debuff-style effect with no gating at all. It always applies and takes away 2 power
   ([upstream](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/Classes/CardObjects/OMNCards.php#L805)).

4. **Dynamic modifier carried through `$param` itself** (`auric_shards_red`,
   `third_party/talishar/Classes/CardObjects/OMNCards.php`) — the modifier amount isn't fixed in the hook at all. The
   caller passes the amount as the effect parameter, and `EffectPowerModifier` returns that same
   value as a number ([upstream](https://github.com/Talishar/Talishar/blob/ffaa1d4450e586581511c3b6a01b9675a58e4dfe/Classes/CardObjects/OMNCards.php#L1290)). For `auric_shards_red`, its `EntersArenaAbility()`
   passes 4, so the bonus is 4.

Takeaway for new cards: pick the shape that matches the rules text before writing the hooks —
"always on for the rest of combat" needs `IsCombatEffectPersistent`, "scales with something"
usually means encoding the scale factor into the `AddCurrentTurnEffect`/layer parameter rather than
hardcoding it in `EffectPowerModifier`, and "only while a mode is active" is the suffixed-ID pattern
in [[tal-recipe-currentturneffect-suffix]].
