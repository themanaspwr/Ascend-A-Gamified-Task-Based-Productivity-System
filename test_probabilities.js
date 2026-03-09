import { initState, applyQuestReward, openChest } from './js/gameEngine.js';
import { QUEST_CATALOGUE } from './js/quests.js';

console.log("=== Testing Variable Reward System ===\n");

let state = initState('Tester');
const testQuest = QUEST_CATALOGUE.core[0];

const results = { legendary: 0, chest: 0, small_bonus: 0, none: 0 };
const iterations = 1000;

for (let i = 0; i < iterations; i++) {
    // Reset state flags that prevent completing
    state.questsCompleted[testQuest.id] = 0;

    const req = applyQuestReward(state, testQuest);

    if (req.bonusAlerts.length === 0) {
        results.none++;
    } else {
        const type = req.bonusAlerts[0].type;
        results[type] = (results[type] || 0) + 1;
    }
}

console.log(`Results after ${iterations} quests completed:`);
console.log(`- None (expected ~70%): ${((results.none / iterations) * 100).toFixed(1)}%`);
console.log(`- Small Bonus (expected ~20%): ${((results.small_bonus / iterations) * 100).toFixed(1)}%`);
console.log(`- Chest (expected ~9%): ${((results.chest / iterations) * 100).toFixed(1)}%`);
console.log(`- Legendary (expected ~1%): ${((results.legendary / iterations) * 100).toFixed(1)}%`);

console.log("\n=== Testing Chest Opening ===");
state.inventory.chests = 100;
const chestResults = {};
for (let i = 0; i < 100; i++) {
    const res = openChest(state);
    if (res.success) {
        chestResults[res.reward.type] = (chestResults[res.reward.type] || 0) + 1;
    }
}
console.log("Chest contents from 100 opens:");
console.log(chestResults);

console.log("\n=== Testing Mystery Quest logic ===");
const mysteryQuest = QUEST_CATALOGUE.dynamicPool.find(q => q.isMystery);
state.questsCompleted[mysteryQuest.id] = 0;
const mReq = applyQuestReward(state, mysteryQuest);
console.log("Mystery completed alerts:", mReq.bonusAlerts);
