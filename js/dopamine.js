// dopamine.js — Dopamine Bank system

export const REWARD_CATALOGUE = [
    { id: 'rew_youtube', label: 'Watch YouTube', cost: 30, icon: '▶️', desc: '30 min of YouTube' },
    { id: 'rew_games', label: 'Play Games', cost: 50, icon: '🎮', desc: '1 hour of gaming' },
    { id: 'rew_movie', label: 'Movie Night', cost: 80, icon: '🎬', desc: 'Full movie or episode' },
    { id: 'rew_social', label: 'Guilt-free Browse', cost: 20, icon: '📱', desc: '15 min casual scroll' },
    { id: 'rew_snack', label: 'Treat Yourself', cost: 40, icon: '🍕', desc: 'Your favourite snack' },
    { id: 'rew_nap', label: 'Power Nap', cost: 25, icon: '😴', desc: 'A well-earned rest' },
];

export function getRewards() {
    return REWARD_CATALOGUE;
}
