import { Pos } from "@bloxd";
import { TowerGame } from "../game";
import { GameMap, SubMap } from "./Map";
import { sayCaptainDialogue } from "../utils";

export class Pine extends GameMap {
    static readonly id = "pine";
    static readonly displayName = "Pinewood Circuit";
    static readonly lobby = {
        pads: [
            {
                rect: [ [11, 5, -15], [9, 5, -17] ],
                block: "Green Concrete"
            },
            {
                rect: [ [3, 5, -15], [1, 5, -17] ],
                block: "Green Concrete"
            }
        ],
        npc: {
            position: [6.5, 5, -19.5],
            type: "general",
            direction: 0,
            interactionPrompt: "Infos"
        }
    } as const;
    static readonly gemReward = 200;
    static readonly xpReward = 400;
    static readonly difficulty = 2;

    readonly towerPlaceBlocks = ["Pine Grass Block", "Overgrown Pine Grass Block"] as const;
    protected readonly offset = [ 320, -320, 320 ] as const;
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
        position: [ 10.5, 0, 1.5],
        direction: 0
    } as const;
    readonly enemyConfig = {
        overrides: {}
    } as const;
    protected readonly initialBaseHealth = 100;
    protected readonly timeBetweenWaves = 10_000;
    readonly path = ([
        [2.5, 0, 5.5],
        [17.5, 0, 5.5],
        [20.5, 0, 7.5],
        [23.5, 0, 12.5],
        [24, 0, 20],
        [25.5, 0, 23.5],
        [28.5, 0, 25.5],
        [30.5, 0, 29.5],
        [28.5, 0, 32.5],
        [24.5, 0, 32],
        [19.5, 0, 28],
        [13.5, 0, 19.5],
        [10, 0, 19],
        [5, 0, 18.5]
    ] as const).map(pos => this.localToGlobalPos(pos));
    readonly playerSpawn = [ 1, 0, 1 ] as const;
    readonly id = Pine.id;
    readonly displayName = Pine.displayName;
    readonly gemReward = Pine.gemReward;
    readonly xpReward = Pine.xpReward;
    readonly initialCoins = 200;
    protected readonly waveRewardFactor = 100;


    constructor(game: TowerGame, playerCount: number) {
        super(game, playerCount);
        this.init();
    }
}
Pine satisfies SubMap;