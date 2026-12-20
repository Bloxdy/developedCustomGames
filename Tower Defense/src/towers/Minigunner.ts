import type { Pos, PlayerId } from "@bloxd";
import { SubTower, Tower } from "./Tower";
import { debugLog, doParticleGunshot, playGameSound } from "../utils";
import { TowerGame } from "../game";

export class Minigunner extends Tower {
    static readonly config = {
        type: "minigunner",
        displayName: "Minigunner",
        description: "Mow down enemies!",
        mobType: "NPC",
        variation: "sanjay",
        customMobSettings: {
            heldItemName: "Minigun",
            armour: {
                Helmet: { itemName: "Military Helmet"},
                Chestplate: { itemName: "Green Wood Chestplate"},
                Gauntlets: { itemName: "Military Gauntlets"},
                Leggings: { itemName: "Gray Wood Leggings"},
                Boots: { itemName: "Military Boots" }
            }
        },
        cost: 1000,
        gemCost: 1000,
        image: "Minigun",
        stats: {
            damage: 2,
            interval: 250,
            reach: 10
        },
        levelConfig: [
            { cost: 0 },
            {
                interval: 200,
                cost: 800
            },
            {
                damage: 3,
                cost: 1600
            },
            {
                damage: 6,
                cost: 4000
            }
        ],
        placementLimit: 2,
        detectedModifiers: [ "armoured" ]
    } as const;

    readonly config = Minigunner.config;

    constructor(spawnPos: Pos, ownerId: PlayerId, game: TowerGame) {
        super(spawnPos, ownerId, game);
        this.init();
    }

    protected override visualiseAttack(enemyPos: Pos) {
        const theta = this.lastHeadingAngle;
        const [ x, y, z ] = this.position;
        const offset = [-0.07, 0.95, 2.2];
        const s = Math.sin(theta);
        const c = Math.cos(theta);
        const origin = [
            x + s * offset[2] + c * offset[0],
            y + offset[1],
            z + c * offset[2] + s * offset[0]
        ] as Pos;

        doParticleGunshot({
            fromPos: origin,
            toPos: enemyPos,
            spray: [0.05, 0.05, 0.05]
        });
        playGameSound("submachine_shot_0", origin);
    }
};
Minigunner satisfies SubTower;