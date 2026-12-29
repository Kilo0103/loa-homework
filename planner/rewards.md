# 2부 황금 나침반 / 주간 수급 adapter (2026-12-29)
Pure browser ESM, no dependencies or network. No existing repo edits.

## Inputs / rules
- `q`: manually **verified reward grade 1–9**, NOT ordinary combat power or raw reward power.
- `gearAverage`, `accessoryAverage`: previous week highest respective eight-slot averages. Gear threshold separate from Q.
- `xp`: previous week actual earned XP. 100/slot, char max 600, roster max400, blessing increases slots by 2, picks by 1, special probability 30→50%. No base XP/paid-only case is flagged for confirmation.
- Eligible: 1700+, path quest completed, no applicable Ark Booster blocking compass.
- Actual offers at Wednesday opening entered manually: id, type, normal/special, binding, optional gear special variant. No simulated chance. Missing binding is unresolved and not credited. Since high-grade slots are sampled first and duplicate type is prohibited within grade, previous selections halve weight for the next grade, no independent probability formula.
- Output each possible bundle separately with recipient-specific bound gold map, common silver/circulating, raw items/gear and qualified 1Lv tradable gem units. Material key totals are display convenience; **creditOptimizerPrefs** enforces owner/binding/explicit mapping. Gear credited only when confirmed eligible same-grade unpolished head is supported; other gear remains pending. No gear ΔP inferred.
- Scope rules are only 12/29 knowledge: actual reward selection does not cost gold; opportunity cost is forgone reward, not market conversion.
- For preview from Q/average unknown, don't fake: collect actual grade, average or show unresolved. Candidate compare callback can use existing solver; provide requiredCirculating and requiredBound; Pareto options aren't a single gold-equivalent rank. Unresolved candidates excluded from verified frontier. Missing offers must be visibly incomplete.
- Weekly bound-gold forecast: explicit selected/cleared events, planned expenses and income, conditional/RNG separate. Reserve chronological running deficit includes opening balance; only income actually confirmed received before cost is credited to reserve; future planned raid/compass excluded for conservative reserve. Unknown dispatch cost produces no safe-to-spend claim.
- Dispatch general 5 successful direct across roster then instant quests (5 basic/char/day); cost by achieved IL, 300 example only. Tickets priority; char-bound then circulating. `commissionDay` validates count/unlock, not actual order; `forecastLedger` consumes ordered events and is not a simulated reward generator.
- Raid static 12/23 rules have explicit version gate. Dec30 changes require refreshed official rules. Add max 2 per character and distinct raid validation at UI/orchestration (not each isolated reward).
- `externalActualBundle` handles manually observed Hell/Naraka or other source, probability null; no expenditure/drop forecast.
- Sources: exported SOURCES links. Exact compass tables official 12/23, guide 12/23; raid rows source-authored public transcription 12/27 of official patch.
- Known limits: no reward threshold table (raw reward power→grade), no actual user inventory, no exact dispatch IL cost table, no current user reward offers, no binding inference, no solver integration test. Do not treat data as Dec30 verification.

## Minimal use
```js
import {compareActualOffers,creditOptimizerPrefs} from './compass-rewards.mjs';
const result=compareActualOffers({
 context:{scope:'character',owner:'char-id',q:4,gearAverage:1750,accessoryAverage:1725},
 offers:[{id:'visible-1',type:'boundGold',tier:'normal'}],
 xp:100,
 evaluate:(base,bundle)=>{
  const applied=creditOptimizerPrefs(prefs,bundle,{charId:'char-id',assetMap:{
    'relic-mana-core':'보구 마력핵',
    'accessory-mana-core':'장신구 마력핵',
    'engraving-manual':'각인 비법서',
    'lumenter-fusion':'루멘테르 융화 재료'
  }});
  // Caller: run existing solve using applied.prefs, retain pending items.
  // Return {feasible,requiredCirculating,requiredBound} from verified route.
  // Null is allowed when solver does not yet support equivalent inputs.
  return null;
 },baseState:base
});
```

Run `node compass-rewards.test.mjs` (44 assertions).

### Actual offer type mapping
캐릭터: weapon 무기 / gauntlet 완갑 / head 머리 / chest 상의 / legs 하의 / shoulder 견갑 / gloves 장갑 / belt 허리띠 / seal 인장 / relic 성물 / necklace 목걸이 / earring 귀걸이 / ring 반지 / bracelet 팔찌 / boundGold 캐릭터 귀속 골드 / arkGridGem 아크 그리드 젬 / relicManaCore 보구 마력핵 / accessoryManaCore 장신구 마력핵.
원정대: gem 광휘 보석 / relicEngravingBag 유물 각인서 랜덤 주머니 / cardPack 카드팩 / engravingManual 각인 비법서 / silver 실링 / fusion 루멘테르 융화 재료.
Node: 33 compass/reserve tests + 7 raid/forecast/actual bundle tests + 4 forecast/budget/inventory tests.

## Browser integration (efficiency subtabs)
- 황금 나침반: settlement date + manual reward grade / previous week gear and accessory highest eight-slot average / XP / blessing. Actual options can be entered separately for each character and shared roster record. Changing settlement date with recorded offers requires explicit confirmation before clearing; no automatic reset. Selection preview never changes growth inventory or dashboard balances.
- Confirmed unpolished same-grade rare/heroic/legendary head pieces can be credited to the existing corresponding growth material inventory; other equipment effects require explicit verified growth data.
- Binding unknown means not credited. Circulating gold receipts do not implicitly expand the user's chosen budget cap.
- Daily: user-selected actual/planned gold commissions and actual dispatch unit cost; uncertain income excluded from guaranteed reserve. Weekly: dashboard route summary and actual Frontier stages, current secondary public 1–15 quantity table with missing characters flagged. No glyph/gem income invented.
- Hell/Naraka: confirmed free actual bundle only; paid options, drop probabilities, and direct P unknown are not calculated.
- Browser tests `CHROMIUM_PATH=/path/to/chromium node planner/reward.browser-test.cjs` and `planner/efficiency.browser-test.cjs`: 1280,390,320px, actual legal candidate, no mutation, scope persistence, daily reserve, gem forecast, Hell/Naraka, hidden tabs, no overflow/JS errors, API key mock omitted.
