import type { BlockbenchAnimationSchema, Pos, PlayerId } from "@bloxd";
import { SubTower, Tower } from "./Tower";
import { CustomPose, debugLog, doParticleGunshot, playGameSound, setEntityPose } from "../utils";
import { TowerGame } from "../game";

const sniperPose: CustomPose = {
    "ArmLeftMesh": {
        "rotation": [ 137.58240267832724, 11.894331339738104, 24.417597321672726 ]
    },
    "ArmRightMesh": {
        "rotation": [ 120.72230746178175, -14.079044636696038, -29.485985791094784 ]
    },
    "TorsoNode": {
        "rotation": [ -60, 0, 0 ],
        "position": [ 0, -10, 0 ]
    },
    "HeadMesh": {
        "rotation": [ 60, 0, 0 ]
    },
    "LegLeftMesh": {
        "rotation": [ -90, 10, 0 ],
        "position": [ 0, -10, 0 ]
    },
    "LegRightMesh": {
        "rotation": [ -90, -10, 0 ],
        "position": [ 0, -10, 0 ]
    }
};

export class Sniper extends Tower {
    static readonly config = {
        type: "sniper",
        displayName: "Sniper",
        mobType: "NPC",
        variation: "sanjay",
        customMobSettings: {
            heldItemName: "AWP",
            armour: {
                Helmet: { itemName: "Military Helmet"},
                Chestplate: { itemName: "Green Wood Chestplate"},
                Gauntlets: { itemName: "Military Gauntlets"},
                Leggings: { itemName: "Gray Wood Leggings"},
                Boots: { itemName: "Military Boots" }
            }
        },
        cost: 600,
        gemCost: 400,
        image: "AWP",
        stats: {
            damage: 100,
            interval: 5000,
            reach: 50
        },
        levelConfig: [
            { damage: 1, cost: 0 },
            { damage: 1, cost: 20 },
            { damage: 1, cost: 50 },
            { damage: 1, cost: 60 }
        ],
        detectedModifiers: [ "armoured" ]
    } as const;
    static canPlaceTower(position: Pos, blockName: string) {
        if(position[1] >= 0) return {
            result: true
        };
        return {
            result: false,
            reason: "Snipers need to be placed at higher elevation!"
        };
    }

    readonly config = Sniper.config;

    constructor(spawnPos: Pos, ownerId: PlayerId, game: TowerGame) {
        super(spawnPos, ownerId, game);
        this.init();
        setEntityPose(this.mobId, sniperPose);
    }

    protected override visualiseAttack(enemyPos: Pos) {
        const theta = this.lastHeadingAngle;
        const [ x, y, z ] = this.position;
        const offset = [0, 0.22, 2.65];
        const s = Math.sin(theta);
        const c = Math.cos(theta);
        const origin = [
            x + s * offset[2],
            y + offset[1],
            z + c * offset[2]
        ] as Pos;

        doParticleGunshot({
            fromPos: origin,
            toPos: enemyPos
        });
        playGameSound("rifle_shot_0", origin);
    }
};
Sniper satisfies SubTower;