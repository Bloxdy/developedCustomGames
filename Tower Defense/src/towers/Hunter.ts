import type { Pos, PlayerId } from "@bloxd";
import { SubTower, Tower } from "./Tower";
import { debugLog, doParticleGunshot, playGameSound, randomPick } from "../utils";
import { TowerGame } from "../game";

export class Hunter extends Tower {
    static readonly config = {
        type: "hunter",
        displayName: "Hunter",
        mobType: "NPC",
        variation: "isabel",
        customMobSettings: {
            heldItemName: "M16",
            armour: {
                Helmet: { itemName: "Wood Helmet"},
                Chestplate: { itemName: "Wood Chestplate"},
                Gauntlets: { itemName: "Green Wood Gauntlets"},
                Leggings: { itemName: "Wood Leggings"},
                Boots: { itemName: "Green Wood Boots" }
            }
        },
        cost: 150,
        gemCost: 100,
        image: "Wood Chestplate",
        stats: {
            damage: 2,
            interval: 1000,
            reach: 8
        },
        levelConfig: [
            { cost: 0 },
            {
                interval: 600,
                cost: 100
            },
            {
                damage: 4,
                reach: 10,
                cost: 400
            },
            {
                damage: 6,
                reach: 13,
                cost: 1000
            }
        ],
        detectedModifiers: [ "armoured" ]
    } as const;

    readonly config = Hunter.config;

    constructor(spawnPos: Pos, ownerId: PlayerId, game: TowerGame) {
        super(spawnPos, ownerId, game);
        this.init();
    }

    protected override visualiseAttack(enemyPos: Pos) {
        const theta = this.lastHeadingAngle;
        const [ x, y, z] = this.position;
        const offset = [0, 1.22, 1.75];
        const origin = [
            x + Math.sin(theta) * offset[2],
            y + offset[1],
            z + Math.cos(theta) * offset[2]
        ] as Pos;

        doParticleGunshot({
            fromPos: origin,
            toPos: enemyPos
        });
        playGameSound("semiAuto_shot_0", origin);
    }
};
Hunter satisfies SubTower;