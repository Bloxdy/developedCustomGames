import { Pos } from "@bloxd";
import { TowerGame } from "../game";
import { GameMap, SubMap } from "./Map";

export class Snow extends GameMap {
    static readonly id = "snow";
    static readonly displayName = "Snow";
    static readonly lobby = {
        pads: [
            {
                rect: [ [-4, 5, -10], [-6, 5, -12] ],
                block: "Cyan Concrete"
            },
            {
                rect: [ [-10, 5, -4], [-12, 5, -6] ],
                block: "Cyan Concrete"
            }
        ],
        npc: {
            position: [-9.5, 5, -9.5],
            type: "portal_mage",
            direction: Math.PI/4,
            interactionPrompt: "Infos"
        }
    } as const;
    static readonly gemReward = 400;
    static readonly xpReward = 600;
    static readonly requiredLevels = 15;
    static readonly difficulty = 3;

    readonly towerPlaceBlocks = ["Snow", "Packed Snow"] as const;
    protected readonly offset = [ 960, -320, 960 ] as const;
    protected readonly waveData = [
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 500,
                    amount: 2
                },
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 4
                },
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 7
                },
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 500,
                    amount: 6
                },
                {
                    type: "zombie_fast",
                    spawnAfter: 2000,
                    spawnDelay: 1000,
                    amount: 3
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 800,
                    amount: 5
                },
                {
                    type: "zombie_fast",
                    spawnAfter: 800,
                    spawnDelay: 1600,
                    amount: 5
                },
                {
                    type: "skeleton",
                    spawnAfter: 3000,
                    spawnDelay: 1000,
                    amount: 5
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 3
                },
                {
                    type: "skeleton",
                    spawnAfter: 3000,
                    spawnDelay: 1000,
                    amount: 6
                },
                {
                    type: "zombie_fast",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 6
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 6
                },
                {
                    type: "zombie_fast",
                    spawnAfter: 0,
                    spawnDelay: 2000,
                    amount: 4
                },

                {
                    type: "zombie_corrupted",
                    spawnAfter: 2000,
                    spawnDelay: 2000,
                    amount: 4
                },
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_corrupted",
                    spawnAfter: 1000,
                    spawnDelay: 1500,
                    amount: 5
                },
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 3
                },
                {
                    type: "skeleton",
                    spawnAfter: 2000,
                    spawnDelay: 1000,
                    amount: 5
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_boss",
                    spawnAfter: 2000,
                    amount: 1
                },
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    amount: 5,
                    spawnDelay: 2000
                },
                {
                    type: "skeleton",
                    spawnAfter: 1000,
                    spawnDelay: 2000,
                    amount: 5
                },
                {
                    type: "zombie_fast",
                    spawnAfter: 3000,
                    spawnDelay: 500,
                    amount: 3
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_corrupted",
                    spawnAfter: 2000,
                    spawnDelay: 2000,
                    amount: 7
                },
                {
                    type: "zombie_fast",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 8
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_corrupted",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 10
                },
                {
                    type: "zombie_fast",
                    spawnAfter: 2000,
                    amount: 5,
                    spawnDelay: 2000
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_corrupted",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 10
                },
                {
                    type: "skeleton",
                    spawnAfter: 1000,
                    amount: 5,
                    spawnDelay: 2000
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_corrupted",
                    spawnAfter: 0,
                    spawnDelay: 2000,
                    amount: 10
                },
                {
                    type: "skeleton_boss",
                    spawnAfter: 10000
                }
            ]
        }
    ] as const;
    protected readonly npcData = {
        position: [ 14.5, 0, -2.5],
        direction: 0
    } as const;
    readonly enemyConfig = {
        overrides: {
            "zombie_normal": { mobType: "Frost Zombie" },
            "zombie_fast": { mobType: "Frost Zombie" },
            "skeleton": { mobType: "Frost Skeleton" }
        },
        speedMult: 1.3,
        healthMult: 0.8
    } as const;
    protected readonly initialBaseHealth = 100;
    protected readonly timeBetweenWaves = 10_000;
    protected readonly waveRewardFactor = 100;
    readonly path = ([
        [4.5, 0, 3.5],
        [24.5, 0, 3.5],
        [27.5, 0, 5.5],
        [29.5, 0, 9.5],
        [27.5, 0, 13.5],
        [24.5, 0, 15.5],
        [9.5, 0, 15.5],

        [5.5, 0, 17.5],
        [3.5, 0, 21.5],
        [5.5, 0, 25.5],
        [8.5, 0, 27.5],
        [27, 1, 27.5]
    ] as const).map(pos => this.localToGlobalPos(pos));
    readonly playerSpawn = [ 1, 0, 1 ] as const;
    readonly displayName = Snow.displayName;
    readonly id = Snow.id;
    readonly gemReward = Snow.gemReward;
    readonly xpReward = Snow.xpReward;
    readonly initialCoins = 200;

    constructor(game: TowerGame, playerCount: number) {
        super(game, playerCount);
        this.init();
    }
}
Snow satisfies SubMap;