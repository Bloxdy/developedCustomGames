import type { Pos, PlayerId } from "@bloxd";
import { SubTower, Tower } from "./Tower";
import { debugLog, doParticleGunshot, playGameSound } from "../utils";
import { TowerGame } from "../game";

export class Archer extends Tower {
    static readonly config = {
        type: "archer",
        displayName: "Archer",
        mobType: "NPC",
        variation: "leo",
        customMobSettings: {
            heldItemName: "Wood Bow",
            armour: {
                Helmet: { itemName: "Wood Helmet"},
                Chestplate: { itemName: "Wood Chestplate"},
                Gauntlets: { itemName: "Green Wood Gauntlets"},
                Leggings: { itemName: "Wood Leggings"},
                Boots: { itemName: "Green Wood Boots" }
            }
        },
        gemCost: 0,
        autoOwn: true,
        image: "Wood Bow",
        cost: 100,
        stats: {
            damage: 4,
            interval: 2500,
            reach: 6
        },
        levelConfig: [
            { cost: 0 },
            {
                reach: 10,
                cost: 50
            },
            {
                damage: 7,
                interval: 2000,
                cost: 150
            },
            {
                damage: 8,
                interval: 1800,
                cost: 500
            }
        ],
        detectedModifiers: []
    } as const;

    readonly config = Archer.config;

    constructor(spawnPos: Pos, ownerId: PlayerId, game: TowerGame) {
        super(spawnPos, ownerId, game);
        this.init();
    }

    protected override visualiseAttack(enemyPos: Pos) {
        const theta = this.lastHeadingAngle;
        const [ x, y, z] = this.position;
        const offset = [0, 1.25, 0.75];
        const origin = [
            x + Math.sin(theta) * offset[2],
            y + offset[1],
            z + Math.cos(theta) * offset[2]
        ] as Pos;

        doParticleGunshot({
            fromPos: origin,
            toPos: enemyPos,
            texture: "arrow",
            color: [255, 255, 255, 1],
            size: 0.5,
            velocity: 35
        });
        playGameSound("bow", origin);
    }
};
Archer satisfies SubTower;