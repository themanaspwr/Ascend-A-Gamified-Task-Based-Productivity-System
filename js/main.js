// main.js — App entry point. Wires everything together.

import { loadState, saveState, loginUser, registerUser, logout, getToken } from './storage.js';
import { initState, applyQuestReward, openChest, tickDecay, awardXP, awardDP, spendDP, appendLog, generateRandomQuest } from './gameEngine.js';
import { isDailyResetNeeded, resetDailyQuests, isWeeklyResetNeeded, resetWeeklyQuests, QUEST_CATALOGUE, getQuestById } from './quests.js';
import { unlockNode, canUnlock, SKILL_TREE } from './skills.js';
import { checkLoginReward } from './login.js';
import {
    renderAll, renderQuestPanel, renderSkillTree, renderDopamineBank, renderActivityLog, renderLoginCalendar, renderCharacterPanel,
    showLevelUpOverlay, showSkillUnlockToast, showLoginModal, showRandomQuestModal,
    showChestModal, showChestReward, showLegendaryOverlay,
    showSetupModal, hideModal,
} from './ui.js';

// ── State ────────────────────────────────────────────────────────────────────

let state = null;

function save() { saveState(state); }

// ── Bootstrap ────────────────────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', async () => {
    // If we have a token, attempt to auto-login by fetching state
    if (getToken()) {
        const loaded = await loadState();
        if (loaded) {
            state = loaded;
            bootApp();
            return;
        }
    }

    // Otherwise show the new Auth wall
    showAuthUI();
});

function showAuthUI() {
    document.getElementById('auth-overlay').classList.add('active');
    setupAuthHandlers();
}

function bootApp() {
    // Migrations
    if (state.coreIndex === undefined) state.coreIndex = 0;
    if (state.dynamicCompletedToday === undefined) state.dynamicCompletedToday = 0;
    if (state.bossProgress === undefined) state.bossProgress = {};
    if (state.weeklyProgress === undefined) state.weeklyProgress = 0;

    // Weekly quest reset
    if (isWeeklyResetNeeded(state)) {
        resetWeeklyQuests(state);
        save();
    }

    // Daily quest reset
    if (isDailyResetNeeded(state)) {
        resetDailyQuests(state);
        save();
    }

    // Login reward
    const loginReward = checkLoginReward(state);
    if (loginReward) {
        const xpEvents = awardXP(state, loginReward.xp + loginReward.bonusXP,
            `📅 Login Day ${loginReward.day} reward (+${loginReward.xp + loginReward.bonusXP} XP)`);
        awardDP(state, loginReward.dp + loginReward.bonusDP);
        save();
        renderAll(state);
        setTimeout(() => showLoginModal(loginReward), 500);
        for (const ev of xpEvents) showLevelUpOverlay(ev.level, ev.title);
    } else {
        renderAll(state);
    }

    wireHandlers();
    startTimers();
}

// ── Event Wiring ─────────────────────────────────────────────────────────────

function wireHandlers() {
    // Quest completion (event delegation — panel re-renders)
    document.getElementById('quest-panel')?.addEventListener('click', e => {
        const btn = e.target.closest('.btn-complete');
        if (!btn) return;

        const id = btn.dataset.questId;
        const type = btn.dataset.questType;

        // Find quest in catalogue
        const quest = getQuestById(id);
        if (!quest) return;

        // Apply reward
        const rewardResult = applyQuestReward(state, quest);
        const xpEvents = rewardResult.xpEvents || [];
        const unlockedNew = rewardResult.unlockedNew || false;
        const bonusAlerts = rewardResult.bonusAlerts || [];

        save();

        // Animate XP bar
        renderAll(state);
        flashXPBar();

        if (unlockedNew) {
            showToast('New Quest Unlocked!', 'success');
        }

        // Handle Variable Reward System Modals/Toasts
        for (const alert of bonusAlerts) {
            if (alert.type === 'legendary') {
                showLegendaryOverlay(alert.xp, alert.title);
            } else if (alert.type === 'chest') {
                showChestModal();
            } else if (alert.type === 'small_bonus') {
                if (alert.xp) showToast(`✨ Surprise Bonus! +${alert.xp} XP`, 'success');
                if (alert.dp) showToast(`✨ Surprise Bonus! +${alert.dp} DP`, 'success');
            } else if (alert.type === 'mystery') {
                showToast(`🕵️ Mystery Completed! +${alert.xp} XP, +${alert.dp} DP`, 'success');
            }
        }

        for (const ev of xpEvents) {
            showLevelUpOverlay(ev.level, ev.title);
        }

        // Random quest button
        document.getElementById('btn-random-quest')?.addEventListener('click', handleRandomQuest, { once: true });
    });

    // Random quest button — use capture on the panel to catch re-renders
    document.getElementById('quest-panel')?.addEventListener('click', e => {
        if (e.target.id === 'btn-random-quest') handleRandomQuest();
    });

    // Open chest buttons (Dashboard)
    document.getElementById('character-panel')?.addEventListener('click', e => {
        const btn = e.target.closest('#btn-open-chest');
        if (!btn) return;
        showChestModal();
    });

    // Open chest button (Modal)
    document.getElementById('chest-modal')?.addEventListener('click', e => {
        const btn = e.target.closest('.btn-open-chest');
        if (!btn) return;

        const result = openChest(state);
        if (result.success) {
            showChestReward(result.reward.desc);
            save();
            renderAll(state);
            for (const ev of result.xpEvents || []) {
                setTimeout(() => showLevelUpOverlay(ev.level, ev.title), 2600); // after chest modal closes
            }
        }
    });

    // Skill unlock (event delegation)
    document.getElementById('skill-panel')?.addEventListener('click', e => {
        const btn = e.target.closest('.btn-unlock');
        if (!btn) return;
        const nodeId = btn.dataset.skillId;
        if (canUnlock(nodeId, state)) {
            const node = unlockNode(nodeId, state);
            if (node) {
                appendLog(state, `🌳 Skill Unlocked: ${node.label}`, 0, 0);
                save();
                renderAll(state);
                showSkillUnlockToast(node.label);
            }
        }
    });

    // DP spending (event delegation)
    document.getElementById('dopamine-panel')?.addEventListener('click', e => {
        const btn = e.target.closest('.btn-spend');
        if (!btn || btn.disabled) return;
        const cost = parseInt(btn.dataset.rewardCost, 10);
        const label = btn.dataset.rewardLabel;
        const result = spendDP(state, cost, label);
        if (!result.success) {
            showToast(result.reason, 'error');
        } else {
            save();
            renderDopamineBank(state);
            renderCharacterPanel(state);
            renderActivityLog(state);
            showToast(`🎉 Enjoy: ${label}!`, 'success');
        }
    });

    // Login reward modal dismiss
    document.getElementById('btn-claim-login')?.addEventListener('click', () => {
        hideModal('login-modal');
    });

    // Add Logout Button Header Click
    document.getElementById('btn-logout')?.addEventListener('click', () => {
        logout();
    });
}

function setupAuthHandlers() {
    const loginForm = document.getElementById('form-login');
    const registerForm = document.getElementById('form-register');
    const btnSwitchToReg = document.getElementById('btn-switch-register');
    const btnSwitchToLog = document.getElementById('btn-switch-login');
    const authError = document.getElementById('auth-error');

    btnSwitchToReg?.addEventListener('click', () => {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        authError.textContent = '';
    });

    btnSwitchToLog?.addEventListener('click', () => {
        registerForm.style.display = 'none';
        loginForm.style.display = 'block';
        authError.textContent = '';
    });

    loginForm?.addEventListener('submit', async e => {
        e.preventDefault();
        const user = document.getElementById('login-user').value.trim();
        const pass = document.getElementById('login-pass').value.trim();
        try {
            const fetchedState = await loginUser(user, pass);
            document.getElementById('auth-overlay').classList.remove('active');
            if (fetchedState) {
                state = fetchedState;
                bootApp();
            } else {
                // Logged in but no state ever saved? Initialize a new one.
                state = initState(user);
                save();
                bootApp();
            }
        } catch (err) {
            authError.textContent = err.message;
        }
    });

    registerForm?.addEventListener('submit', async e => {
        e.preventDefault();
        const user = document.getElementById('reg-user').value.trim();
        const pass = document.getElementById('reg-pass').value.trim();
        try {
            await registerUser(user, pass);
            // Auto login after register
            await loginUser(user, pass);
            document.getElementById('auth-overlay').classList.remove('active');

            // First time user init
            state = initState(user);
            save();
            bootApp();
        } catch (err) {
            authError.textContent = err.message;
        }
    });
}

function handleRandomQuest() {
    const quest = generateRandomQuest();
    showRandomQuestModal(quest, () => {
        // User accepted the random quest — complete it immediately
        const xpEvents = applyQuestReward(state, quest);
        save();
        renderAll(state);
        flashXPBar();
        for (const ev of xpEvents) showLevelUpOverlay(ev.level, ev.title);
        showToast(`⚡ Random Quest done! +${quest.xp} XP`, 'success');
    });
}

// ── Timers ────────────────────────────────────────────────────────────────────

function startTimers() {
    // XP decay tick every 60 seconds
    setInterval(() => {
        tickDecay(state);
        save();
        renderCharacterPanel(state);
        renderActivityLog(state);
    }, 60_000);

    // Midnight daily/weekly check
    setInterval(() => {
        let changed = false;
        if (isWeeklyResetNeeded(state)) {
            resetWeeklyQuests(state);
            changed = true;
        }
        if (isDailyResetNeeded(state)) {
            resetDailyQuests(state);
            changed = true;
        }
        if (changed) {
            save();
            renderAll(state);
        }
    }, 60_000);
}

// ── Micro-animations ──────────────────────────────────────────────────────────

function flashXPBar() {
    const bar = document.querySelector('.xp-bar .progress-fill');
    if (!bar) return;
    bar.classList.add('xp-flash');
    setTimeout(() => bar.classList.remove('xp-flash'), 800);
}

function showToast(msg, type = 'info') {
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('toast-in'));
    setTimeout(() => {
        t.classList.remove('toast-in');
        setTimeout(() => t.remove(), 400);
    }, 2500);
}
