/*import type { Pos, PlayerId } from "@bloxd";
import { setTimeout } from "@plugins/helpers";
import { SubTower, Tower } from "./Tower";
import { debugLog, doParticleGunshot, normalizeVector, squaredDistance, vectorSubtract } from "../utils";
import { TowerGame } from "../game";

export class Fireballer extends Tower {
    static readonly config = {
        type: "fireballer",
        displayName: "Fireballer",
        mobType: "NPC",
        variation: "default",
        customMobSettings: {
            heldItemName: "Fireball",
            armour: {
                Helmet: { itemName: "Sanguine Helmet" },
                Chestplate: { itemName: "Sanguine Chestplate"},
                Gauntlets: { itemName: "Sanguine Gauntlets"},
                Leggings: { itemName: "Sanguine Leggings"},
                Boots: { itemName: "Sanguine Boots" }
            }
        },
        cost: 20,
        gemCost: 100,
        image: "Fireball",
        stats: {
            damage: 1,
            interval: 1000,
            reach: 15
        },
        levelConfig: [
            { damage: 1, cost: 0 },
            { damage: 1, cost: 20 },
            { damage: 1, cost: 50 },
            { damage: 1.5, cost: 60 }
        ]
    } as const;

    readonly config = Fireballer.config;

    constructor(spawnPos: Pos, ownerId: PlayerId, game: TowerGame) {
        super(spawnPos, ownerId, game);
        this.init();
    }

    // Send a fireball towards the enemy.
    // Should be safe since damaging entities + breaking blocks is disabled, and mobs have collideEntities off
    protected override visualiseAttack(enemyPos: Pos) {
        const origin = [this.position[0], this.position[1] + 1.5, this.position[2]] as Pos;

        const baseSpeed = 20;
        const direction = normalizeVector(vectorSubtract(enemyPos, origin));
        const distance = Math.sqrt(squaredDistance(enemyPos, origin));
        const duration = distance / baseSpeed * 1000;

        const eId = api.attemptCreateThrowable(this.ownerId, "Fireball", origin, direction);
        if(eId !== null) {
            setTimeout(() => {
                try { api.deleteThrowable(eId); } catch { }
            }, duration);
        }
    }

    protected override updateVisuals() {
        
    }
};
Fireballer satisfies SubTower;*/