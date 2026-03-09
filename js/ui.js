// ui.js — All DOM rendering. Never mutates game state directly.
import { xpForLevel, calculateTitle } from './gameEngine.js';
import { QUEST_CATALOGUE, getDailyProgress, getQuestById } from './quests.js';
import { SKILL_TREE, canUnlock, getNodeProgress } from './skills.js';
import { REWARD_CATALOGUE } from './dopamine.js';
import { getLoginRewardTable } from './login.js';

// ── Utility ─────────────────────────────────────────────────────────────────

function progressBar(pct, cls = '') {
  const filled = Math.round(pct / 5);   // 20 segments
  const empty = 20 - filled;
  return `<div class="progress-bar ${cls}">
    <div class="progress-fill" style="width:${pct}%"></div>
    <span class="progress-label">${pct}%</span>
  </div>`;
}

function statBar(label, value, icon) {
  const pct = Math.min(100, value);
  return `<div class="stat-row">
    <span class="stat-icon">${icon}</span>
    <span class="stat-label">${label}</span>
    <div class="stat-bar">
      <div class="stat-fill" style="width:${pct}%"></div>
    </div>
    <span class="stat-value">${value}</span>
  </div>`;
}

// ── Character Panel ──────────────────────────────────────────────────────────

export function renderCharacterPanel(state) {
  const el = document.getElementById('character-panel');
  if (!el) return;

  const xpNeeded = xpForLevel(state.level);
  const xpPct = Math.min(100, Math.round((state.currentXP / xpNeeded) * 100));
  const title = calculateTitle(state.level);

  el.innerHTML = `
    <div class="panel-header">
      <span class="panel-icon">⚔️</span>
      <h2>CHARACTER</h2>
    </div>
    <div class="character-name">${state.playerName}</div>
    <div class="level-badge">
      <span class="level-num">LVL ${state.level}</span>
      <span class="level-title">${title}</span>
    </div>
    <div class="xp-section">
      <div class="xp-label">XP: ${state.currentXP} / ${xpNeeded}
        <span class="total-xp">Total: ${state.totalXP}</span>
      </div>
      ${progressBar(xpPct, 'xp-bar')}
    </div>
    <div class="streak-row">
      <div class="streak-item">
        <span class="streak-icon">🔥</span>
        <span>Login Streak</span>
        <strong>${state.loginStreak} days</strong>
      </div>
      <div class="streak-item">
        <span class="streak-icon">⚡</span>
        <span>Activity</span>
        <strong>${state.activityStreak} quests</strong>
      </div>
    </div>
    
    <div class="inventory-section">
      ${(state.inventory && state.inventory.chests > 0) ? `
      <div class="inventory-row">
        <div><span class="inv-icon">🎁</span> Reward Chests: <strong>${state.inventory.chests}</strong></div>
        <button class="btn-open-chest-small" id="btn-open-chest">OPEN</button>
      </div>` : ''}
      ${(state.inventory && state.inventory.streakTokens > 0) ? `
      <div class="inventory-row">
        <div><span class="inv-icon">🛡️</span> Streak Tokens: <strong>${state.inventory.streakTokens}</strong></div>
      </div>` : ''}
      ${(state.activeMultipliers && state.activeMultipliers.xp > 1) ? `
      <div class="inventory-row">
        <div><span class="inv-icon">⚡</span> Active Multiplier: <span class="active-multiplier">${state.activeMultipliers.xp}x XP</span></div>
      </div>` : ''}
    </div>

    <div class="dp-badge">
      <span>🧠 Dopamine Bank</span>
      <strong>${state.dp} DP</strong>
    </div>
    <div class="stats-section">
      <h3>STATS</h3>
      ${statBar('Strength', state.stats.strength, '💪')}
      ${statBar('Intelligence', state.stats.intelligence, '🧠')}
      ${statBar('Charisma', state.stats.charisma, '✨')}
      ${statBar('Wealth', state.stats.wealth, '💰')}
      ${statBar('Discipline', state.stats.discipline, '🎯')}
    </div>`;
}

// ── Quest Panel ──────────────────────────────────────────────────────────────

function questCard(quest, isDone, type, progress, target) {
  const doneClass = isDone ? 'quest-done' : '';
  let btn;
  if (isDone) {
    btn = `<span class="quest-completed-badge">✓ Done</span>`;
  } else if (progress !== undefined && target !== undefined) {
    btn = `<button class="btn-complete" data-quest-id="${quest.id}" data-quest-type="${type}">Progress (${progress}/${target})</button>`;
  } else {
    btn = `<button class="btn-complete" data-quest-id="${quest.id}" data-quest-type="${type}">Complete Quest</button>`;
  }

  return `<div class="quest-card ${doneClass}">
    <div class="quest-info">
      <span class="quest-icon">${quest.icon}</span>
      <div>
        <div class="quest-name">${quest.name}</div>
        <div class="quest-desc">${quest.desc}</div>
        <div class="quest-rewards">+${quest.xp} XP &nbsp;|&nbsp; +${quest.dp} DP</div>
      </div>
    </div>
    ${btn}
  </div>`;
}

export function renderQuestPanel(state) {
  const el = document.getElementById('quest-panel');
  if (!el) return;

  const { done, total, pct } = getDailyProgress(state);

  let coreHtml = '';
  if (state.coreIndex < QUEST_CATALOGUE.core.length) {
    coreHtml = questCard(QUEST_CATALOGUE.core[state.coreIndex], false, 'core');
  } else {
    coreHtml = `<div class="quest-completed-badge" style="text-align: center; padding: 20px;">🎉 Core Quests Complete for Today!</div>`;
  }

  let dynHtml = '';
  if (state.dynamicCompletedToday < 3 && state.activeDynamicQuest) {
    const dq = getQuestById(state.activeDynamicQuest);
    if (dq) dynHtml = questCard(dq, false, 'dynamic');
  } else {
    dynHtml = `<div class="quest-completed-badge" style="text-align: center; padding: 20px;">⚡ Dynamic Quests Complete for Today!</div>`;
  }

  let weekHtml = '';
  if (state.activeWeeklyQuest) {
    const wq = getQuestById(state.activeWeeklyQuest);
    if (wq) {
      const isDone = state.questsCompleted[wq.id];
      let html = questCard(wq, !!isDone, 'weekly', state.weeklyProgress, wq.target);
      if (!isDone) {
        const wpct = Math.min(100, Math.round((state.weeklyProgress / wq.target) * 100));
        html += progressBar(wpct, 'weekly-bar');
      }
      weekHtml = `<div>${html}</div>`;
    }
  }

  const bossHtml = QUEST_CATALOGUE.boss.map(q => {
    const isDone = !!state.questsCompleted[q.id];
    const prog = state.bossProgress[q.id] || 0;
    let html = questCard(q, isDone, 'boss', prog, q.target);
    if (!isDone) {
      const bpct = Math.min(100, Math.round((prog / q.target) * 100));
      html += progressBar(bpct, 'boss-bar');
    }
    return `<div>${html}</div>`;
  }).join('');

  el.innerHTML = `
    <div class="panel-header">
      <span class="panel-icon">📜</span>
      <h2>QUESTS</h2>
      <button class="btn-random-quest" id="btn-random-quest">⚡ Random Quest</button>
    </div>

    <div class="quest-section">
      <div class="quest-section-header">
        <h3>🛡️ Core Daily</h3>
        <span class="quest-progress-text">${state.coreIndex}/${QUEST_CATALOGUE.core.length}</span>
      </div>
      ${progressBar(Math.round((state.coreIndex / QUEST_CATALOGUE.core.length) * 100), 'daily-bar')}
      <div class="quest-list">${coreHtml}</div>
    </div>

    <div class="quest-section">
      <div class="quest-section-header">
        <h3>⚡ Dynamic Daily</h3>
        <span class="quest-progress-text">${state.dynamicCompletedToday}/3</span>
      </div>
      ${progressBar(Math.round((state.dynamicCompletedToday / 3) * 100), 'daily-bar')}
      <div class="quest-list">${dynHtml}</div>
    </div>

    <div class="quest-section">
      <h3>📅 Weekly Challenge</h3>
      <div class="quest-list">${weekHtml}</div>
    </div>

    <div class="quest-section boss-section">
      <h3>🐉 Boss Quests</h3>
      <div class="quest-list">${bossHtml}</div>
    </div>`;
}

// ── Skill Tree Panel ─────────────────────────────────────────────────────────

const TREE_LABELS = {
  strength: { icon: '💪', color: '#ef4444' },
  intelligence: { icon: '🧠', color: '#3b82f6' },
  charisma: { icon: '✨', color: '#a855f7' },
  discipline: { icon: '🎯', color: '#f59e0b' },
  wealth: { icon: '💰', color: '#10b981' },
};

function skillNode(node, state) {
  const unlocked = state.skills[node.id];
  const unlockable = canUnlock(node.id, state);
  const progress = getNodeProgress(node.id, state);
  const taskPct = progress ? progress.taskPct : 0;

  let cls = 'skill-node';
  if (unlocked) cls += ' unlocked';
  else if (unlockable) cls += ' unlockable';
  else cls += ' locked';

  const lockIcon = unlocked ? '✓' : (unlockable ? '🔓' : '🔒');
  const btn = (!unlocked && unlockable)
    ? `<button class="btn-unlock" data-skill-id="${node.id}">Unlock</button>`
    : '';

  return `<div class="${cls}" data-tree="${node.tree}">
    <div class="skill-node-header">
      <span class="skill-icon">${node.icon}</span>
      <span class="skill-lock-icon">${lockIcon}</span>
    </div>
    <div class="skill-node-label">${node.label}</div>
    ${!unlocked ? `<div class="skill-progress-mini">
      <div class="skill-prog-bar">
        <div class="skill-prog-fill" style="width:${taskPct}%;background:${TREE_LABELS[node.tree]?.color || '#00d4ff'}"></div>
      </div>
      <span class="skill-prog-txt">${progress ? progress.tasksDone : 0}/${node.tasksRequired} tasks</span>
    </div>` : '<div class="skill-unlocked-text">UNLOCKED</div>'}
    ${btn}
  </div>`;
}

export function renderSkillTree(state) {
  const el = document.getElementById('skill-panel');
  if (!el) return;

  const trees = ['strength', 'intelligence', 'charisma', 'discipline', 'wealth'];

  const treesHtml = trees.map(tree => {
    const nodes = SKILL_TREE.filter(n => n.tree === tree);
    const meta = TREE_LABELS[tree];
    const nodesHtml = nodes.map(n => skillNode(n, state)).join('<div class="skill-connector">→</div>');
    return `<div class="skill-tree-col">
      <div class="skill-tree-title" style="color:${meta.color}">${meta.icon} ${tree.charAt(0).toUpperCase() + tree.slice(1)}</div>
      <div class="skill-tree-row">${nodesHtml}</div>
    </div>`;
  }).join('');

  el.innerHTML = `
    <div class="panel-header">
      <span class="panel-icon">🌳</span>
      <h2>SKILL TREES</h2>
    </div>
    <div class="skill-trees">${treesHtml}</div>`;
}

// ── Dopamine Bank Panel ───────────────────────────────────────────────────────

export function renderDopamineBank(state) {
  const el = document.getElementById('dopamine-panel');
  if (!el) return;

  const rewardsHtml = REWARD_CATALOGUE.map(r => {
    const canAfford = state.dp >= r.cost;
    return `<div class="reward-card ${canAfford ? '' : 'reward-locked'}">
      <span class="reward-icon">${r.icon}</span>
      <div class="reward-info">
        <div class="reward-name">${r.label}</div>
        <div class="reward-desc">${r.desc}</div>
      </div>
      <button class="btn-spend ${canAfford ? '' : 'btn-disabled'}"
              data-reward-id="${r.id}" data-reward-cost="${r.cost}" data-reward-label="${r.label}"
              ${canAfford ? '' : 'disabled'}>
        ${r.cost} DP
      </button>
    </div>`;
  }).join('');

  el.innerHTML = `
    <div class="panel-header">
      <span class="panel-icon">🧠</span>
      <h2>DOPAMINE BANK</h2>
    </div>
    <div class="dp-balance">
      <div class="dp-amount">${state.dp}</div>
      <div class="dp-label">Dopamine Points</div>
    </div>
    <div class="dp-tip">💡 Complete quests to earn DP. Spend it on entertainment you deserve.</div>
    <div class="rewards-list">${rewardsHtml}</div>`;
}

// ── Activity Log Panel ────────────────────────────────────────────────────────

export function renderActivityLog(state) {
  const el = document.getElementById('log-panel');
  if (!el) return;

  const entries = (state.activityLog || []).slice(0, 20);
  const html = entries.length === 0
    ? '<div class="log-empty">No activity yet. Complete a quest to get started!</div>'
    : entries.map(e => {
      const xpTag = e.xpDelta > 0 ? `<span class="log-xp">+${e.xpDelta} XP</span>` :
        e.xpDelta < 0 ? `<span class="log-xp neg">${e.xpDelta} XP</span>` : '';
      const dpTag = e.dpDelta > 0 ? `<span class="log-dp">+${e.dpDelta} DP</span>` :
        e.dpDelta < 0 ? `<span class="log-dp neg">${e.dpDelta} DP</span>` : '';
      return `<div class="log-entry">
          <span class="log-time">${e.time}</span>
          <span class="log-msg">${e.message}</span>
          <span class="log-rewards">${xpTag}${dpTag}</span>
        </div>`;
    }).join('');

  el.innerHTML = `
    <div class="panel-header">
      <span class="panel-icon">📋</span>
      <h2>ACTIVITY LOG</h2>
    </div>
    <div class="log-list">${html}</div>`;
}

// ── Login Calendar Panel ──────────────────────────────────────────────────────

export function renderLoginCalendar(state) {
  const el = document.getElementById('login-panel');
  if (!el) return;

  const table = getLoginRewardTable();
  const streak = state.loginStreak || 0;

  const days = table.map((r, i) => {
    const dayNum = i + 1;
    const claimed = dayNum <= streak;
    const active = dayNum === streak;
    let cls = 'login-day';
    if (claimed) cls += ' claimed';
    if (active) cls += ' active';

    return `<div class="${cls}">
      <div class="login-day-num">Day ${dayNum}</div>
      <div class="login-reward-xp">+${r.xp} XP</div>
      <div class="login-reward-dp">+${r.dp} DP</div>
      ${r.bonus ? '<div class="login-bonus">🌟</div>' : ''}
      ${claimed ? '<div class="login-check">✓</div>' : ''}
    </div>`;
  }).join('');

  el.innerHTML = `
    <div class="panel-header">
      <span class="panel-icon">📅</span>
      <h2>DAILY LOGIN</h2>
    </div>
    <div class="login-streak-info">
      🔥 Current Streak: <strong>${streak} days</strong>
    </div>
    <div class="login-calendar">${days}</div>`;
}

// ── Modals & Overlays ─────────────────────────────────────────────────────────

export function showLevelUpOverlay(level, title) {
  const overlay = document.getElementById('levelup-overlay');
  if (!overlay) return;
  overlay.querySelector('.levelup-level').textContent = `LEVEL ${level}`;
  overlay.querySelector('.levelup-title').textContent = title;
  overlay.classList.add('active');
  setTimeout(() => overlay.classList.remove('active'), 3000);
}

export function showSkillUnlockToast(nodeName) {
  const toast = document.getElementById('skill-toast');
  if (!toast) return;
  toast.textContent = `🌳 Skill Unlocked: ${nodeName}`;
  toast.classList.add('visible');
  setTimeout(() => toast.classList.remove('visible'), 3000);
}

export function showLoginModal(reward) {
  const modal = document.getElementById('login-modal');
  if (!modal) return;
  modal.querySelector('.login-modal-day').textContent = `Day ${reward.day}`;
  modal.querySelector('.login-modal-streak').textContent = `🔥 ${reward.streak}-Day Streak`;
  modal.querySelector('.login-modal-rewards').innerHTML =
    `+${reward.xp + reward.bonusXP} XP &nbsp;|&nbsp; +${reward.dp + reward.bonusDP} DP` +
    (reward.bonus ? `<br><span class="bonus-badge">${reward.bonus}</span>` : '');
  modal.classList.add('active');
}

export function showChestModal() {
  const modal = document.getElementById('chest-modal');
  if (!modal) return;
  modal.querySelector('.chest-reward-reveal').style.display = 'none';
  modal.querySelector('#chest-btn-group').style.display = 'flex';
  modal.classList.add('active');
}

export function showChestReward(rewardDesc) {
  const modal = document.getElementById('chest-modal');
  if (!modal) return;
  const reveal = modal.querySelector('.chest-reward-reveal');
  reveal.textContent = rewardDesc;
  reveal.style.display = 'block';
  modal.querySelector('#chest-btn-group').style.display = 'none';

  setTimeout(() => {
    modal.classList.remove('active');
  }, 2500);
}

export function showLegendaryOverlay(xp, title) {
  const overlay = document.getElementById('legendary-overlay');
  if (!overlay) return;
  overlay.querySelector('.legendary-xp').textContent = `+${xp} XP`;
  overlay.querySelector('.legendary-title').textContent = title;
  overlay.classList.add('active');
  setTimeout(() => overlay.classList.remove('active'), 4000);
}

export function showRandomQuestModal(quest, onAccept) {
  const modal = document.getElementById('random-quest-modal');
  if (!modal) return;
  modal.querySelector('.rq-name').textContent = quest.name;
  modal.querySelector('.rq-rewards').innerHTML = `+${quest.xp} XP &nbsp;|&nbsp; +${quest.dp} DP`;
  const btn = modal.querySelector('#btn-accept-random');
  btn.onclick = () => { modal.classList.remove('active'); onAccept(); };
  modal.querySelector('#btn-decline-random').onclick = () => modal.classList.remove('active');
  modal.classList.add('active');
}

export function showSetupModal() {
  const modal = document.getElementById('setup-modal');
  if (modal) modal.classList.add('active');
}

export function hideModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('active');
}

// ── Full Re-render ────────────────────────────────────────────────────────────

export function renderAll(state) {
  renderCharacterPanel(state);
  renderQuestPanel(state);
  renderSkillTree(state);
  renderDopamineBank(state);
  renderActivityLog(state);
  renderLoginCalendar(state);
}
