// skills.js — Skill tree data and unlock logic

// Each node: { id, label, desc, tree, tier, requires[], xpRequired, tasksRequired, taskIds[], statBoost }
export const SKILL_TREE = [
    // ─── Strength Tree ───────────────────────────────────────────────────────
    {
        id: 'str_stamina1', label: 'Stamina I', tree: 'strength', tier: 0,
        desc: 'Your endurance is improving.',
        requires: [], xpRequired: 0, tasksRequired: 3, taskIds: ['daily_exercise'],
        statBoost: { strength: 2 }, icon: '🏃',
    },
    {
        id: 'str_stamina2', label: 'Stamina II', tree: 'strength', tier: 1,
        desc: 'Sustained effort is becoming second nature.',
        requires: ['str_stamina1'], xpRequired: 100, tasksRequired: 8, taskIds: ['daily_exercise'],
        statBoost: { strength: 3 }, icon: '🏃',
    },
    {
        id: 'str_athletics', label: 'Athleticism', tree: 'strength', tier: 2,
        desc: 'Your body is becoming a finely tuned machine.',
        requires: ['str_stamina2'], xpRequired: 300, tasksRequired: 5, taskIds: ['boss_run5k'],
        statBoost: { strength: 5 }, icon: '⚡',
    },
    {
        id: 'str_endurance', label: 'Endurance', tree: 'strength', tier: 3,
        desc: 'Peak physical form unlocked.',
        requires: ['str_athletics'], xpRequired: 600, tasksRequired: 3, taskIds: ['boss_run5k'],
        statBoost: { strength: 8, discipline: 3 }, icon: '🔱',
    },

    // ─── Intelligence Tree ───────────────────────────────────────────────────
    {
        id: 'int_solver', label: 'Problem Solver', tree: 'intelligence', tier: 0,
        desc: 'You can break problems down effectively.',
        requires: [], xpRequired: 0, tasksRequired: 5, taskIds: ['daily_learn', 'daily_build'],
        statBoost: { intelligence: 2 }, icon: '🧩',
    },
    {
        id: 'int_builder', label: 'Builder', tree: 'intelligence', tier: 1,
        desc: 'You create things that matter.',
        requires: ['int_solver'], xpRequired: 150, tasksRequired: 5, taskIds: ['daily_build'],
        statBoost: { intelligence: 3, wealth: 1 }, icon: '🔨',
    },
    {
        id: 'int_architect', label: 'Architect', tree: 'intelligence', tier: 2,
        desc: 'You design systems, not just solutions.',
        requires: ['int_builder'], xpRequired: 400, tasksRequired: 3, taskIds: ['boss_project', 'boss_milestone'],
        statBoost: { intelligence: 6, discipline: 2 }, icon: '🏛️',
    },

    // ─── Charisma Tree ───────────────────────────────────────────────────────
    {
        id: 'cha_communicator', label: 'Communicator', tree: 'charisma', tier: 0,
        desc: 'You express yourself clearly.',
        requires: [], xpRequired: 0, tasksRequired: 3, taskIds: ['daily_read', 'side_journal'],
        statBoost: { charisma: 2 }, icon: '💬',
    },
    {
        id: 'cha_confidence', label: 'Confidence', tree: 'charisma', tier: 1,
        desc: 'You carry yourself with presence.',
        requires: ['cha_communicator'], xpRequired: 200, tasksRequired: 5, taskIds: ['side_network', 'boss_meetup'],
        statBoost: { charisma: 4 }, icon: '🎯',
    },
    {
        id: 'cha_social_intel', label: 'Social Intelligence', tree: 'charisma', tier: 2,
        desc: 'You read rooms and connect deeply.',
        requires: ['cha_confidence'], xpRequired: 500, tasksRequired: 3, taskIds: ['boss_meetup', 'boss_launch'],
        statBoost: { charisma: 6, wealth: 2 }, icon: '🌐',
    },

    // ─── Discipline Tree ─────────────────────────────────────────────────────
    {
        id: 'dis_focused', label: 'Focused', tree: 'discipline', tier: 0,
        desc: 'You can concentrate when it counts.',
        requires: [], xpRequired: 0, tasksRequired: 5, taskIds: ['daily_clean', 'daily_build'],
        statBoost: { discipline: 2 }, icon: '🎯',
    },
    {
        id: 'dis_consistent', label: 'Consistent', tree: 'discipline', tier: 1,
        desc: 'You show up every day.',
        requires: ['dis_focused'], xpRequired: 250, tasksRequired: 7, taskIds: ['daily_exercise', 'daily_build'],
        statBoost: { discipline: 4, strength: 1 }, icon: '📅',
    },
    {
        id: 'dis_ironwill', label: 'Iron Will', tree: 'discipline', tier: 2,
        desc: 'Nothing can stop your momentum.',
        requires: ['dis_consistent'], xpRequired: 600, tasksRequired: 10, taskIds: ['daily_exercise'],
        statBoost: { discipline: 7, strength: 3 }, icon: '⚔️',
    },

    // ─── Wealth Tree ─────────────────────────────────────────────────────────
    {
        id: 'wea_tracker', label: 'Budget Tracker', tree: 'wealth', tier: 0,
        desc: 'You know where your money goes.',
        requires: [], xpRequired: 0, tasksRequired: 3, taskIds: ['side_budget'],
        statBoost: { wealth: 2 }, icon: '💰',
    },
    {
        id: 'wea_planner', label: 'Financial Planner', tree: 'wealth', tier: 1,
        desc: 'You plan ahead for financial goals.',
        requires: ['wea_tracker'], xpRequired: 150, tasksRequired: 5, taskIds: ['side_budget', 'side_plan'],
        statBoost: { wealth: 4 }, icon: '📊',
    },
    {
        id: 'wea_investor', label: 'Investor', tree: 'wealth', tier: 2,
        desc: 'Your money works as hard as you do.',
        requires: ['wea_planner'], xpRequired: 400, tasksRequired: 3, taskIds: ['boss_project', 'boss_launch'],
        statBoost: { wealth: 6, intelligence: 2 }, icon: '📈',
    },
];

export function getTaskCountForNode(state, node) {
    // Count completions of any of the node's qualifying taskIds
    let count = 0;
    for (const tid of node.taskIds) {
        // daily quests store raw count
        count += state.questsCompleted[tid] || 0;
        // side/boss store dated keys — count all matching
        for (const key of Object.keys(state.questsCompleted)) {
            if (key.startsWith(tid + '_')) count += 1;
        }
    }
    return count;
}

export function canUnlock(nodeId, state) {
    const node = SKILL_TREE.find(n => n.id === nodeId);
    if (!node) return false;
    if (state.skills[nodeId]) return false; // already unlocked

    // Prereqs
    for (const req of node.requires) {
        if (!state.skills[req]) return false;
    }

    // XP gate
    if (state.totalXP < node.xpRequired) return false;

    // Task count gate
    const count = getTaskCountForNode(state, node);
    if (count < node.tasksRequired) return false;

    return true;
}

export function unlockNode(nodeId, state) {
    if (!canUnlock(nodeId, state)) return false;
    const node = SKILL_TREE.find(n => n.id === nodeId);
    state.skills[nodeId] = true;

    // Boost stats
    if (node.statBoost) {
        for (const [stat, val] of Object.entries(node.statBoost)) {
            if (state.stats[stat] !== undefined) {
                state.stats[stat] = Math.min(100, state.stats[stat] + val);
            }
        }
    }
    return node;
}

export function getNodeProgress(nodeId, state) {
    const node = SKILL_TREE.find(n => n.id === nodeId);
    if (!node) return null;
    const tasksDone = getTaskCountForNode(state, node);
    return {
        tasksDone: Math.min(tasksDone, node.tasksRequired),
        tasksRequired: node.tasksRequired,
        xpHave: state.totalXP,
        xpRequired: node.xpRequired,
        taskPct: Math.min(100, Math.round((tasksDone / node.tasksRequired) * 100)),
    };
}
