const KEY = "echo-last-light-save-v1";
const BACKUP = KEY + "-backup";

export const freshState = () => ({
  version: 1, player: { x: 420, y: 980, level: 1, xp: 0, hp: 100, maxHp: 100, stamina: 100, skillPoints: 0, gold: 35, emeralds: 0, diamonds: 0, kills: 0, skills: { power:0, vitality:0, focus:0 } },
  inventory: ["ashblade","mosscoat","redherb"], equipment: { weapon:"ashblade", armor:"mosscoat", relic:null },
  quests: { "first-light":"active", "quiet-roots":"active", "old-song":"active" },
  progress: { hunters:0 }, opened:[], secrets:[], bossDefeated:false, dungeon:{bossDefeated:false,chestOpened:false,trapCount:0}, discovered:["camp"], settings:{ music:0.35, sfx:0.7 }
});

export const SaveSystem = {
  load() {
    for (const key of [KEY, BACKUP]) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed.version === 1 && parsed.player && Array.isArray(parsed.inventory)) return parsed;
      } catch { /* try backup */ }
    }
    return freshState();
  },
  save(state) {
    try {
      const raw = JSON.stringify({ ...state, savedAt: Date.now() });
      const current = localStorage.getItem(KEY);
      if (current) localStorage.setItem(BACKUP, current);
      localStorage.setItem(KEY, raw);
      return true;
    } catch (error) {
      console.warn("Save failed", error);
      return false;
    }
  },
  clear() { localStorage.removeItem(KEY); localStorage.removeItem(BACKUP); }
};
