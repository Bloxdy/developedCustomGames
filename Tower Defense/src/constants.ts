import type { Pos } from "@bloxd";

export const MODE: "DEV" | "PROD" = "DEV";

export const LOBBY_POS = [0,-320, 0] as Pos;

export const TUTORIAL_NPC_POS = [27.5, 6, 6.5] as const;
export const SHOP_NPC_POS = [6.5, 6, 26.5] as const;

export const colors = {
    red: "#990000",
    green: "#00ff00",
    darkgreen: "#00a030",
    yellow: "#ffff00",
    orange: "#ff9100",
    cyan: "#45debd",
    gold: "#ffc300",
    silver: "#cecece",
    bronze: "#cd7f32",
    purple: "#5d0565"
};

/** List of all valid map ids.
 * Must follow: `[A-Za-z0-9_]`, 1-29 chars
 */
export const mapIds = [
    "tutorial",
    "pine",
    "snow",
    "desert",
    "unlimited"
] as const;
export type MapId = typeof mapIds[number];

/** List of all valid enemy types */
export const enemyTypes = [
    "zombie_normal",
    "zombie_fast",
    "zombie_corrupted",
    "zombie_boss",
    "forest_king",
    "skeleton",
    "scorpion",
    "easy_boss",
    "skeleton_boss"
] as const;
export type EnemyType = typeof enemyTypes[number];

/** List of all valid tower types */
export const towerTypes = [
    "hunter",
    "butcher",
    //"knight",
    "minigunner",
    "sniper",
    "archer",
    //"fireballer"
] as const;
export type TowerType = typeof towerTypes[number];