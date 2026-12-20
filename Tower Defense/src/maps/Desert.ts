import { TowerGame } from "../game";
import { GameMap, SubMap } from "./Map";

export class Desert extends GameMap {
    static readonly id = "desert";
    static readonly displayName = "Desert";
    static readonly lobby = {
        pads: [
            {
                rect: [ [24, 5, -4], [22, 5, -6] ],
                block: "Yellow Concrete"
            },
            {
                rect: [ [18, 5, -10], [16, 5, -12] ],
                block: "Yellow Concrete"
            }
        ],
        npc: {
            position: [21.5, 5, -9.5],
            type: "jackal_priest",
            direction: 7/4 * Math.PI,
            interactionPrompt: "Infos"
        }
    } as const;
    static readonly gemReward = 250;
    static readonly xpReward = 500;
    static readonly difficulty = 1;

    readonly towerPlaceBlocks = ["Sand", "Sandstone", "Sandstone Bricks", "Smooth Sandstone"] as const;
    protected readonly offset = [ 1280, -320, 1280 ] as const;
    protected readonly waveData = [
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 1000,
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
                    spawnDelay: 1200,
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
                    spawnAfter: 4000,
                    spawnDelay: 1000,
                    amount: 5
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_fast",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 8
                },
                {
                    type: "skeleton",
                    spawnAfter: 1000,
                    spawnDelay: 2000,
                    amount: 4
                },
                {
                    type: "scorpion",
                    spawnAfter: 4000
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_fast",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 5
                },
                {
                    type: "skeleton",
                    spawnAfter: 1000,
                    spawnDelay: 2000,
                    amount: 3
                },
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 2000,
                    amount: 3
                },
                {
                    type: "scorpion",
                    spawnAfter: 3000,
                    spawnDelay: 3000,
                    amount: 3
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
                {
                    type: "scorpion",
                    spawnAfter: 2000,
                    spawnDelay: 2000,
                    amount: 2
                },
                {
                    type: "zombie_corrupted",
                    spawnAfter: 4000,
                    amount: 2,
                    spawnDelay: 2000
                }
            ]
        },
        {
            enemies: [
                {
                    type: "scorpion",
                    spawnAfter: 0,
                    spawnDelay: 2000,
                    amount: 9
                },
                {
                    type: "zombie_boss",
                    spawnAfter: 9000
                },
                {
                    type: "zombie_normal",
                    spawnAfter: 5000,
                    spawnDelay: 2000,
                    amount: 3
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_fast",
                    spawnAfter: 0,
                    spawnDelay: 500,
                    amount: 15
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_corrupted",
                    spawnAfter: 1000,
                    spawnDelay: 4000,
                    amount: 4
                },
                {
                    type: "scorpion",
                    spawnAfter: 2000,
                    spawnDelay: 2000,
                    amount: 4
                },
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 5000,
                    amount: 5
                }
            ]
        },
        {
            enemies: [
                {
                    type: "scorpion",
                    spawnAfter: 0,
                    spawnDelay: 2000,
                    amount: 5
                },
                {
                    type: "zombie_fast",
                    spawnAfter: 1000,
                    spawnDelay: 2000,
                    amount: 8
                },
                {
                    type: "zombie_corrupted",
                    spawnAfter: 4000
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_corrupted",
                    spawnAfter: 0,
                    amount: 5,
                    spawnDelay: 1500,
                },
                {
                    type: "skeleton_boss",
                    spawnAfter: 5000
                },
                {
                    type: "scorpion",
                    spawnAfter: 2000,
                    amount: 2,
                    spawnDelay: 2000
                }
            ]
        }
    ] as const;
    protected readonly npcData = {
        position: [ 4.5, 0, 20.5],
        direction: Math.PI / 2
    } as const;
    readonly enemyConfig = {
        overrides: {
            "zombie_normal": { mobType: "Mummy" },
            "zombie_fast": { mobType: "Mummy" },
            "zombie_boss": { mobType: "Mummy" },
            // "Skeleton" rather than "Draugr Skeleton" because it feels a bit more desert-like
            "skeleton": { mobType: "Skeleton" },
            "skeleton_boss": { mobType: "Skeleton" }
        },
        // The map is very long so it would be too easy with normal health
        healthMult: 1.2
    } as const;
    protected readonly initialBaseHealth = 100;
    protected readonly timeBetweenWaves = 10_000;
    protected readonly waveRewardFactor = 100;
    readonly path = ([
        [9.5, 0, 5.5],
        [9.5, 0, 36.5],
        [10.5, 0, 42.5],
        [13.5, 0, 45.5],
        [16.5, 0, 45.5],
        [19.5, 0, 41.5],
        [20.5, 0, 38.5],
        [20.5, 0, 15.5],
        [22.5, 0, 10.5],
        [25.5, 0, 8.5],
        [27.5, 0, 8.5],
        [30.5, 0, 10.5],
        [32.5, 0, 16.5],
        [32.5, 0, 38.5],
        [34.5, 0, 43.5],
        [36.5, 0, 45.5],
        [39.5, 0, 45.5],
        [42.5, 0, 42.5],
        [43.5, 0, 38.5],
        [43.5, 1, 20.5]
    ] as const).map(pos => this.localToGlobalPos(pos));
    readonly playerSpawn = [ 15, 0, 7 ] as const;
    readonly id = Desert.id;
    readonly displayName = Desert.displayName;
    readonly gemReward = Desert.gemReward;
    readonly xpReward = Desert.xpReward;
    readonly initialCoins = 200;


    constructor(game: TowerGame, playerCount: number) {
        super(game, playerCount);
        this.init();
    }
}
Desert satisfies SubMap;