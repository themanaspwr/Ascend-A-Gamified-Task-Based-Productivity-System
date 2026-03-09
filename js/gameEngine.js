// gameEngine.js — Core state machine and domain logic
import { QUEST_CATALOGUE, pickNewDynamicQuest } from './quests.js';

export const TITLES = [
    { minLevel: 1, title: 'Beginner' },
    { minLevel: 3, title: 'Explorer' },
    { minLevel: 6, title: 'Builder' },
    { minLevel: 10, title: 'Strategist' },
    { minLevel: 15, title: 'Architect' },
    { minLevel: 20, title: 'Legend' },
    { minLevel: 30, title: 'Mythic' },
];

export function calculateTitle(level) {
    let title = TITLES[0].title;
    for (const t of TITLES) {
        if (level >= t.minLevel) title = t.title;
    }
    return title;
}

export function xpForLevel(level) {
    // XP needed to reach next level increases each level
    return Math.floor(100 * Math.pow(1.25, level - 1));
}

export function initState(playerName) {
    const now = Date.now();
    return {
        playerName,
        level: 1,
        totalXP: 0,
        currentXP: 0,
        dp: 0,
        stats: {
            strength: 5,
            intelligence: 5,
            charisma: 5,
            wealth: 5,
            discipline: 5,
        },
        loginStreak: 0,
        activityStreak: 0,
        lastLoginDate: null,
        lastQuestDate: null,
        lastDecayTick: now,
        activityLog: [],
        questsCompleted: {},       // { questId: count }
        dailyQuestReset: null,
        weeklyQuestReset: null,
        coreIndex: 0,
        dynamicCompletedToday: 0,
        activeDynamicQuest: null,
        bossProgress: {},
        activeWeeklyQuest: null,
        weeklyProgress: 0,
        coreAllClear: false,
        skills: {},
        randomQuestPool: [],
        pendingRandomQuest: null,
        createdAt: now,
        // Variable Reward System State
        inventory: { chests: 0, streakTokens: 0 },
        activeMultipliers: { xp: 1, expiresAt: null },
        unlockedAchievements: [],
        unlockedTitles: ['Beginner'],
        activeTitle: 'Beginner'
    };
}

// ── XP & Leveling ──────────────────────────────────────────────────────────

export function awardXP(state, amount, source = '') {
    state.totalXP += amount;
    state.currentXP += amount;

    const events = [];
    let leveled = false;

    while (state.currentXP >= xpForLevel(state.level)) {
        state.currentXP -= xpForLevel(state.level);
        state.level += 1;
        leveled = true;
        const newTitle = calculateTitle(state.level);
        events.push({ type: 'levelUp', level: state.level, title: newTitle });
        appendLog(state, `⬆ Level Up! Now Level ${state.level} — ${newTitle}`, 0, 0);
    }

    if (source) appendLog(state, source, amount, 0);
    return events;
}

export function deductXP(state, amount) {
    // XP Deduction is no longer used for penalties in order to foster positive reinforcement.
    // Kept for potential future mechanics that require spending XP cleanly.
    state.currentXP = Math.max(0, state.currentXP - amount);
    state.totalXP = Math.max(0, state.totalXP - amount);
    // Prevent negative levels
    while (state.level > 1 && state.currentXP < 0) {
        state.level -= 1;
        state.currentXP += xpForLevel(state.level);
    }
}

// ── DP ─────────────────────────────────────────────────────────────────────

export function awardDP(state, amount, source = '') {
    state.dp += amount;
    if (source) appendLog(state, source, 0, amount);
}

export function spendDP(state, cost, label) {
    if (state.dp < cost) return { success: false, reason: `Need ${cost} DP (you have ${state.dp} DP)` };
    state.dp -= cost;
    appendLog(state, `🎮 Spent ${cost} DP on: ${label}`, 0, -cost);
    return { success: true };
}

// ── Quest Rewards ───────────────────────────────────────────────────────────

export function applyQuestReward(state, quest) {
    let newlyCompleted = false;
    let unlockedNew = false;
    const isCore = QUEST_CATALOGUE.core.some(q => q.id === quest.id);
    const isDynamic = QUEST_CATALOGUE.dynamicPool.some(q => q.id === quest.id);
    const isBoss = QUEST_CATALOGUE.boss.some(q => q.id === quest.id);
    const isWeekly = QUEST_CATALOGUE.weeklyPool.some(q => q.id === quest.id);

    if (isBoss) {
        state.bossProgress[quest.id] = (state.bossProgress[quest.id] || 0) + 1;
        if (state.bossProgress[quest.id] >= quest.target && !state.questsCompleted[quest.id]) {
            newlyCompleted = true;
            state.questsCompleted[quest.id] = 1;
        } else {
            return { xpEvents: [], unlockedNew: false };
        }
    } else if (isWeekly) {
        state.weeklyProgress++;
        if (state.weeklyProgress >= quest.target && !state.questsCompleted[quest.id]) {
            newlyCompleted = true;
            state.questsCompleted[quest.id] = 1;
        } else {
            return { xpEvents: [], unlockedNew: false };
        }
    } else {
        newlyCompleted = true;
        state.questsCompleted[quest.id] = (state.questsCompleted[quest.id] || 0) + 1;

        if (isCore) {
            state.coreIndex++;
            unlockedNew = true;
        } else if (isDynamic) {
            state.dynamicCompletedToday++;
            if (state.dynamicCompletedToday < 3) {
                pickNewDynamicQuest(state);
                unlockedNew = true;
            } else {
                state.activeDynamicQuest = null;
            }
        }
    }

    if (!newlyCompleted) return { xpEvents: [], unlockedNew: false, bonusAlerts: [] };

    // Multiplier check
    let multiplier = 1;
    if (state.activeMultipliers.xp > 1) {
        if (state.activeMultipliers.expiresAt && Date.now() > state.activeMultipliers.expiresAt) {
            state.activeMultipliers = { xp: 1, expiresAt: null }; // expired
        } else {
            multiplier = state.activeMultipliers.xp;
        }
    }

    const earnedXP = Math.floor(quest.xp * multiplier);
    const xpEvents = awardXP(state, earnedXP, `✅ ${quest.name} (+${earnedXP} XP)`);
    awardDP(state, quest.dp);

    // Bump stats
    if (quest.statBumps) {
        for (const [stat, val] of Object.entries(quest.statBumps)) {
            if (state.stats[stat] !== undefined) {
                state.stats[stat] = Math.min(100, state.stats[stat] + val);
            }
        }
    }

    state.lastQuestDate = new Date().toISOString();
    state.activityStreak = (state.activityStreak || 0) + 1;

    const bonusAlerts = [];

    // Core clear bonus
    if (isCore && state.coreIndex >= QUEST_CATALOGUE.core.length && !state.coreAllClear) {
        state.coreAllClear = true;
        const bonusAmount = 50 * multiplier;
        const ev = awardXP(state, bonusAmount, `🌟 Core Quests Clear Bonus! (+${bonusAmount} XP)`);
        xpEvents.push(...ev);
    }

    // --- Variable Rewards / Random Drops ---
    // Only drop bonuses for Core / Dynamic quests normally
    if (isCore || isDynamic) {
        const roll = Math.random() * 100;

        if (roll > 99) {
            // 1% Legendary
            const legendaryXP = 500 * multiplier;
            xpEvents.push(...awardXP(state, legendaryXP, `🔥 LEGENDARY DROP: Massive +${legendaryXP} XP!`));

            const titles = ['The Unstoppable', 'Discipline Master', 'Legendary Builder', 'Mythic Hero'];
            const newTitle = titles[Math.floor(Math.random() * titles.length)];
            if (!state.unlockedTitles.includes(newTitle)) {
                state.unlockedTitles.push(newTitle);
            }
            bonusAlerts.push({ type: 'legendary', msg: 'LEGENDARY EVENT TRIGGERED!', xp: legendaryXP, title: newTitle });

        } else if (roll > 90) {
            // 9% Chest
            state.inventory.chests = (state.inventory.chests || 0) + 1;
            bonusAlerts.push({ type: 'chest', msg: 'CHEST FOUND!' });
            appendLog(state, '🎁 Found a Reward Chest!', 0, 0);

        } else if (roll > 70) {
            // 20% Small Bonus
            const isXP = Math.random() > 0.5;
            if (isXP) {
                const bXp = Math.floor((Math.random() * 20 + 10) * multiplier);
                xpEvents.push(...awardXP(state, bXp, `✨ Small Bonus (+${bXp} XP)`));
                bonusAlerts.push({ type: 'small_bonus', xp: bXp });
            } else {
                const bDp = Math.floor(Math.random() * 10 + 5);
                awardDP(state, bDp, `✨ Small Bonus DP (+${bDp} DP)`);
                bonusAlerts.push({ type: 'small_bonus', dp: bDp });
            }
        }
    }

    // Mystery quest special handling (fixed huge rewards)
    if (quest.isMystery) {
        const mXp = 150 * multiplier;
        const mDp = 50;
        xpEvents.push(...awardXP(state, mXp, `🕵️ Mystery Quest Revealed! (+${mXp} XP)`));
        awardDP(state, mDp, `🕵️ Mystery DP (+${mDp} DP)`);
        bonusAlerts.push({ type: 'mystery', msg: 'Mystery Solved!', xp: mXp, dp: mDp });
    }

    return { xpEvents, unlockedNew, bonusAlerts };
}

export function openChest(state) {
    if ((state.inventory.chests || 0) <= 0) return { success: false };

    state.inventory.chests--;

    const roll = Math.random() * 100;
    let rewardObj = {};
    const xpEvents = [];

    if (roll < 40) {
        const xp = Math.floor(Math.random() * 50 + 50);
        xpEvents.push(...awardXP(state, xp, `🎁 Chest Reward: +${xp} XP`));
        rewardObj = { type: 'xp', value: xp, desc: `+${xp} XP` };

    } else if (roll < 70) {
        const dp = Math.floor(Math.random() * 30 + 20);
        awardDP(state, dp, `🎁 Chest Reward: +${dp} DP`);
        rewardObj = { type: 'dp', value: dp, desc: `+${dp} DP` };

    } else if (roll < 85) {
        state.activeMultipliers.xp = 1.5;
        state.activeMultipliers.expiresAt = Date.now() + (24 * 60 * 60 * 1000); // 24 hours
        appendLog(state, `🎁 Chest Reward: 1.5x XP Multiplier for 24 hours!`, 0, 0);
        rewardObj = { type: 'multiplier', value: '1.5x', desc: '1.5x XP Multiplier (24h)' };

    } else if (roll < 95) {
        state.inventory.streakTokens = (state.inventory.streakTokens || 0) + 1;
        appendLog(state, `🎁 Chest Reward: Streak Protection Token`, 0, 0);
        rewardObj = { type: 'token', value: 1, desc: 'Streak Protection Token' };

    } else {
        const ach = 'Treasure Hunter';
        if (!state.unlockedAchievements.includes(ach)) {
            state.unlockedAchievements.push(ach);
        }
        appendLog(state, `🎁 Chest Reward: Rare Achievement [${ach}]`, 0, 0);
        rewardObj = { type: 'achievement', value: ach, desc: `Rare Achievement: ${ach}` };
    }

    return { success: true, reward: rewardObj, xpEvents };
}

// ── XP Decay ───────────────────────────────────────────────────────────────

export function tickDecay(state) {
    const now = Date.now();
    state.lastDecayTick = now;

    const lastQuest = state.lastQuestDate ? new Date(state.lastQuestDate).getTime() : 0;
    const hoursSinceQuest = (now - lastQuest) / 3600000;

    // 24h inactivity behavior (no stat/XP penalties)
    if (hoursSinceQuest > 24 && lastQuest > 0) {
        const penaltyKey = Math.floor(now / 86400000);
        if (state.lastInactivityPenaltyDay !== penaltyKey) {
            state.lastInactivityPenaltyDay = penaltyKey;

            // Streak protection check
            if (state.inventory.streakTokens > 0) {
                state.inventory.streakTokens--;
                appendLog(state, '🛡️ Streak Protection Token used! Streak saved.', 0, 0);
            } else {
                state.activityStreak = 0;
                appendLog(state, 'You missed today\'s quests. A new day starts tomorrow.', 0, 0);
            }
        }
    }
}

// ── Activity Log ────────────────────────────────────────────────────────────

export function appendLog(state, message, xpDelta = 0, dpDelta = 0) {
    const entry = {
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        message,
        xpDelta,
        dpDelta,
    };
    state.activityLog.unshift(entry);
    if (state.activityLog.length > 50) state.activityLog.pop();
}

// ── Random Quest Generator ──────────────────────────────────────────────────

const RANDOM_POOL = [
    { name: 'Take a 10‑minute walk', xp: 25, dp: 15, statBumps: { strength: 1 } },
    { name: 'Do 20 pushups', xp: 30, dp: 18, statBumps: { strength: 2 } },
    { name: 'Learn one new fact', xp: 20, dp: 10, statBumps: { intelligence: 1 } },
    { name: 'Clean your desk', xp: 25, dp: 12, statBumps: { discipline: 1 } },
    { name: 'Drink 2 glasses of water', xp: 15, dp: 8, statBumps: { strength: 1 } },
    { name: 'Meditate for 5 minutes', xp: 22, dp: 14, statBumps: { discipline: 1, charisma: 1 } },
    { name: 'Write 3 goals for today', xp: 20, dp: 10, statBumps: { discipline: 1 } },
    { name: 'Call or text a friend', xp: 18, dp: 12, statBumps: { charisma: 1 } },
    { name: 'Do a breathing exercise', xp: 15, dp: 8, statBumps: { discipline: 1 } },
    { name: 'Sketch an idea on paper', xp: 25, dp: 15, statBumps: { intelligence: 1, charisma: 1 } },
];

export function generateRandomQuest() {
    const pick = RANDOM_POOL[Math.floor(Math.random() * RANDOM_POOL.length)];
    return { ...pick, id: `random_${Date.now()}`, type: 'random', dp: pick.dp };
}
