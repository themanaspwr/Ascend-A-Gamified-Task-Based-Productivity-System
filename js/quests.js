// quests.js — Quest catalogue and state management

export const QUEST_CATALOGUE = {
    core: [
        { id: 'core_exercise', name: 'Exercise', desc: 'Any form of physical activity', xp: 40, dp: 20, icon: '💪', statBumps: { strength: 1, discipline: 1 } },
        { id: 'core_build', name: 'Build Something', desc: 'Work on a project or creation', xp: 50, dp: 30, icon: '🔨', statBumps: { intelligence: 1, discipline: 1 } },
        { id: 'core_learn', name: 'Learn Something', desc: 'Study, read docs, or take a lesson', xp: 35, dp: 15, icon: '📚', statBumps: { intelligence: 2 } },
        { id: 'core_clean', name: 'Clean Workspace', desc: 'Tidy up your work environment', xp: 20, dp: 10, icon: '🧹', statBumps: { discipline: 2 } },
        { id: 'core_plan', name: 'Plan Tomorrow', desc: 'Create a detailed plan for the next day', xp: 40, dp: 20, icon: '🗓️', statBumps: { discipline: 2, wealth: 1 } },
    ],
    dynamicPool: [
        { id: 'dyn_steps', name: 'Walk 2000–5000 steps', desc: 'Get moving and track your steps', xp: 30, dp: 15, icon: '🚶', statBumps: { strength: 1 } },
        { id: 'dyn_pushups', name: 'Do 20 pushups', desc: 'Quick physical challenge', xp: 30, dp: 18, icon: '💪', statBumps: { strength: 2 } },
        { id: 'dyn_read', name: 'Read 10 pages', desc: 'Read a book or long article', xp: 25, dp: 12, icon: '📖', statBumps: { intelligence: 1 } },
        { id: 'dyn_ideas', name: 'Write down 3 ideas', desc: 'Brainstorm new projects or solutions', xp: 30, dp: 15, icon: '💡', statBumps: { intelligence: 1, charisma: 1 } },
        { id: 'dyn_water', name: 'Drink 2 liters of water', desc: 'Stay hydrated', xp: 20, dp: 10, icon: '💧', statBumps: { discipline: 1 } },
        { id: 'dyn_org', name: 'Organize files', desc: 'Clean up your computer or physical files', xp: 25, dp: 12, icon: '🗂️', statBumps: { discipline: 1 } },
        { id: 'dyn_stretch', name: 'Stretch for 5 minutes', desc: 'Flexible body, flexible mind', xp: 20, dp: 10, icon: '🧘', statBumps: { strength: 1 } },
        { id: 'dyn_fact', name: 'Learn one random fact', desc: 'Expand your trivial knowledge', xp: 15, dp: 8, icon: '🧠', statBumps: { intelligence: 1 } },
        { id: 'dyn_mystery1', name: 'Talk to a stranger', desc: 'Step out of your comfort zone', xp: 0, dp: 0, icon: '❓', isMystery: true },
        { id: 'dyn_mystery2', name: 'Try a new recipe', desc: 'Cook something you have never made', xp: 0, dp: 0, icon: '❓', isMystery: true },
        { id: 'dyn_mystery3', name: 'Digital detox for 1 hour', desc: 'No screens, no phones', xp: 0, dp: 0, icon: '❓', isMystery: true },
    ],
    boss: [
        { id: 'boss_project', name: 'Finish a Personal Project', desc: 'Complete a significant personal or work project', target: 5, xp: 200, dp: 100, icon: '🏆', statBumps: { intelligence: 3, discipline: 3, wealth: 2 } },
        { id: 'boss_run10k', name: 'Run 10 km total', desc: 'Accumulate 10km of running', target: 10, xp: 150, dp: 80, icon: '🏃', statBumps: { strength: 5, discipline: 2 } },
        { id: 'boss_book', name: 'Read a full book', desc: 'Finish reading a book from start to finish', target: 10, xp: 180, dp: 90, icon: '📚', statBumps: { intelligence: 5, discipline: 2 } },
        { id: 'boss_launch', name: 'Launch a product', desc: 'Ship a product, post, or service to the world', target: 5, xp: 250, dp: 120, icon: '🚀', statBumps: { intelligence: 3, charisma: 3, wealth: 3 } },
        { id: 'boss_workouts', name: 'Complete 20 workouts', desc: 'Stay consistent with your gym routine', target: 20, xp: 200, dp: 100, icon: '💪', statBumps: { strength: 5, discipline: 5 } },
    ],
    weeklyPool: [
        { id: 'week_exercise', name: 'Exercise 4 times this week', desc: 'Stay active throughout the week', target: 4, xp: 100, dp: 50, icon: '🏋️', statBumps: { strength: 3, discipline: 2 } },
        { id: 'week_build', name: 'Build something 3 times', desc: 'Make significant progress on your creations', target: 3, xp: 120, dp: 60, icon: '🏗️', statBumps: { intelligence: 3, discipline: 2 } },
        { id: 'week_learn', name: 'Learn 5 new concepts', desc: 'Expand your knowledge base', target: 5, xp: 100, dp: 50, icon: '🧠', statBumps: { intelligence: 4 } },
        { id: 'week_steps', name: 'Walk 20,000 steps total', desc: 'Keep moving all week', target: 20, xp: 100, dp: 50, icon: '🚶‍♀️', statBumps: { strength: 2, discipline: 2 } },
    ]
};

export function pickNewDynamicQuest(state) {
    const idx = Math.floor(Math.random() * QUEST_CATALOGUE.dynamicPool.length);
    state.activeDynamicQuest = QUEST_CATALOGUE.dynamicPool[idx].id;
}

export function getTodayKey() {
    return new Date().toISOString().slice(0, 10);
}

export function getThisWeekKey() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (d.getDay() === 0 ? 6 : d.getDay() - 1));
    return d.toISOString().slice(0, 10);
}

export function isDailyResetNeeded(state) {
    return state.dailyQuestReset !== getTodayKey();
}

export function isWeeklyResetNeeded(state) {
    return state.weeklyQuestReset !== getThisWeekKey();
}

export function resetDailyQuests(state) {
    state.coreIndex = 0;
    state.dynamicCompletedToday = 0;
    state.coreAllClear = false;
    pickNewDynamicQuest(state);
    state.dailyQuestReset = getTodayKey();
}

export function resetWeeklyQuests(state) {
    state.weeklyProgress = 0;
    if (state.activeWeeklyQuest) {
        delete state.questsCompleted[state.activeWeeklyQuest];
    }
    const idx = Math.floor(Math.random() * QUEST_CATALOGUE.weeklyPool.length);
    state.activeWeeklyQuest = QUEST_CATALOGUE.weeklyPool[idx].id;
    state.weeklyQuestReset = getThisWeekKey();
}

export function getQuestById(id) {
    for (const pool of Object.values(QUEST_CATALOGUE)) {
        const q = pool.find(q => q.id === id);
        if (q) return q;
    }
    return null;
}

export function getDailyProgress(state) {
    const total = QUEST_CATALOGUE.core.length + 3; // core + 3 dynamic
    const done = state.coreIndex + state.dynamicCompletedToday;
    return { done, total, pct: Math.round((done / total) * 100) };
}

export function getAllQuests() {
    return QUEST_CATALOGUE;
}
