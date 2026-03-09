// login.js — Daily login streak and reward system

const LOGIN_REWARDS = [
    { day: 1, xp: 10, dp: 5, bonus: null },
    { day: 2, xp: 15, dp: 8, bonus: null },
    { day: 3, xp: 20, dp: 10, bonus: null },
    { day: 4, xp: 25, dp: 12, bonus: null },
    { day: 5, xp: 30, dp: 15, bonus: null },
    { day: 6, xp: 40, dp: 20, bonus: null },
    { day: 7, xp: 60, dp: 30, bonus: '🌟 Legendary Week Bonus — +50 XP +50 DP!' },
];

function getTodayStr() {
    return new Date().toISOString().slice(0, 10);
}

function getYesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
}

/**
 * Checks login state and returns reward info if today is a new login day.
 * Returns null if already claimed today.
 */
export function checkLoginReward(state) {
    const today = getTodayStr();

    // Already claimed today
    if (state.lastLoginDate === today) return null;

    // Determine streak
    if (state.lastLoginDate === getYesterdayStr()) {
        // Consecutive day
        state.loginStreak = (state.loginStreak || 0) + 1;
    } else if (state.lastLoginDate !== null) {
        // Missed at least one day — reset streak
        state.loginStreak = 1;
    } else {
        // First time ever
        state.loginStreak = 1;
    }

    state.lastLoginDate = today;

    const day = Math.min(state.loginStreak, 7);
    const entry = LOGIN_REWARDS[day - 1];

    return {
        day,
        xp: entry.xp,
        dp: entry.dp,
        bonus: state.loginStreak >= 7 ? entry.bonus : null,
        streak: state.loginStreak,
        // bonus XP on day 7+
        bonusXP: state.loginStreak >= 7 ? 50 : 0,
        bonusDP: state.loginStreak >= 7 ? 50 : 0,
    };
}

export function getLoginRewardTable() {
    return LOGIN_REWARDS;
}
