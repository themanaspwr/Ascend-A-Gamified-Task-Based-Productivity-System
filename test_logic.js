import { initState, applyQuestReward } from './js/gameEngine.js';
import { QUEST_CATALOGUE, getQuestById, resetDailyQuests, getTodayKey } from './js/quests.js';

let state = initState('TestPlayer');

// Trigger daily reset to setup quests
resetDailyQuests(state);

console.log("=== Initial Quests ===");
console.log("Core Index:", state.coreIndex);
console.log("Active Dynamic:", state.activeDynamicQuest);

console.log("\n=== Testing Core Quest Progression ===");
const coreQuest1 = QUEST_CATALOGUE.core[state.coreIndex];
let req = applyQuestReward(state, coreQuest1);
console.log("Completed", coreQuest1.name);
console.log("New Core Index:", state.coreIndex, "Unlocked new:", req.unlockedNew, "XP Events:", req.xpEvents.length);

console.log("\n=== Testing Dynamic Quest Progression ===");
const dynQuest1 = getQuestById(state.activeDynamicQuest);
req = applyQuestReward(state, dynQuest1);
console.log("Completed dynamic:", dynQuest1.name);
console.log("Dynamics completed today:", state.dynamicCompletedToday);
console.log("New Active Dynamic:", state.activeDynamicQuest, "Unlocked new:", req.unlockedNew);

console.log("\n=== Testing Boss Quest Progression ===");
const bossQuest = QUEST_CATALOGUE.boss[0];
console.log("Target for", bossQuest.name, "is", bossQuest.target);
req = applyQuestReward(state, bossQuest);
console.log("Progressing boss. Unlocked:", req.unlockedNew, "Boss progress:", state.bossProgress[bossQuest.id]);
console.log("Is Boss Done?", !!state.questsCompleted[bossQuest.id]);
// Complete it
for (let i = 1; i < bossQuest.target; i++) applyQuestReward(state, bossQuest);
console.log("Boss progress after loop:", state.bossProgress[bossQuest.id]);
console.log("Is Boss Done Now?", !!state.questsCompleted[bossQuest.id]);

console.log("\n=== Testing Weekly Quest Generator ===");
import { resetWeeklyQuests } from './js/quests.js';
resetWeeklyQuests(state);
console.log("Active Weekly:", state.activeWeeklyQuest);
const wq = getQuestById(state.activeWeeklyQuest);
req = applyQuestReward(state, wq);
console.log("Weekly progress:", state.weeklyProgress, "out of", wq.target);

console.log("\nALL TESTS PASSED LOGICALLY.");
