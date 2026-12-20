// Fair Warning - The following code is very hacky and/or ugly, and some readers may be disgusted.
// View at your own risk.

import { TowerGame } from "../game";
import { GameMap, SubMap } from "./Map";
import { makeComputedArray, sayCaptainDialogue } from "../utils";
import { colors } from "../constants";

export class Unlimited extends GameMap {
    static readonly id = "unlimited";
    static readonly displayName = "Unlimited";
    static readonly lobby = {
        pads: [
            {
                rect: [ [16, 5, 22], [18, 5, 24] ],
                block: "Black Concrete"
            },
            {
                rect: [ [22, 5, 16], [24, 5, 18] ],
                block: "Black Concrete"
            }
        ],
        npc: {
            position: [22.5, 5, 22.5],
            type: "wolf_security",
            direction: 5/4 * Math.PI,
            interactionPrompt: "Infos"
        }
    } as const;
    static readonly gemReward = 5;
    static readonly xpReward = 10;
    static readonly difficulty = 2;

    readonly towerPlaceBlocks = ["Dry Grass Block", "Messy Dirt"] as const;
    protected readonly offset = [ 1600, -320, 1600 ] as const;
    protected readonly waveData = makeComputedArray(index => {
        if(index < 4) {
            return {
                enemies: [
                    {
                        type: "zombie_normal",
                        spawnAfter: 0,
                        spawnDelay: 1000,
                        amount: index + 1
                    }
                ]
            } as const;
        } else if(index < 14) {
            return {
                enemies: [
                    {
                        type: "zombie_normal",
                        spawnAfter: 0,
                        spawnDelay: 1000,
                        amount: index + 1
                    },
                    {
                        type: "zombie_fast",
                        spawnAfter: 2000,
                        spawnDelay: 2000,
                        // Increase by 1 every two waves, starting on wave 5 with 1 enemy
                        amount: Math.floor((index - 2) / 2)
                    }
                ]
            } as const;
        } else {
            return {
                enemies: [
                    {
                        type: "zombie_corrupted",
                        spawnAfter: 0,
                        spawnDelay: 1000,
                        amount: Math.min(15, index - 13)
                    }
                ]
            } as const;
        }
    });
    protected readonly npcData = {
        position: [ 19.5, 0, 10.5],
        direction: 0
    } as const;
    get enemyConfig() {
        return {
            overrides: {},
            healthMult: 1 + Math.max(0, (this.currentWave.index - 14) * 0.1)
        } as const;
    }
    protected readonly initialBaseHealth = 100;
    protected readonly timeBetweenWaves = 10_000;
    readonly path = ([
        [9.5, 0, 10.5],
        [9.5, 0, 12.5],
        [11.5, 0, 14.5],
        [13.5, 0, 15.5],
        [18.5, 0, 15.5],
        [20.5, 0, 16.5],
        [21.5, 0, 17.5],
        [22.5, 0, 19.5],
        [22.5, 0, 22.5],
        [21.5, 0, 24.5],
        [20.5, 0, 25.5],
        [21.5, 0, 24.5],
        [18.5, 0, 26.5],
        [14.5, 0, 26.5],
        [12.5, 0, 27.5],
        [11.5, 0, 28.5],
        [10.5, 0, 30.5],
        [10.5, 0, 32.5],
        [11.5, 0, 34.5],
        [13.5, 0, 36.5],
        [16.5, 0, 37.5],
        [21.5, 0, 37.5],
        [25.5, 0, 35.5],
        [27.5, 0, 32.5],
        [27.5, 0, 27.5],
        [28.5, 0, 25.5],
        [30.5, 0, 22.5],
        [34.5, 0, 22.5],
        [37, 0, 25],
        [38.5, 0, 27.5],
        [38.5, 1, 36.5]
    ] as const).map(pos => this.localToGlobalPos(pos));
    readonly playerSpawn = [ 14, 0, 10 ] as const;
    readonly id = Unlimited.id;
    readonly displayName = Unlimited.displayName;
    readonly gemReward = Unlimited.gemReward;
    readonly xpReward = Unlimited.xpReward;
    readonly initialCoins = 200;
    protected readonly waveRewardFactor = 50;


    constructor(game: TowerGame, playerCount: number) {
        super(game, playerCount);
        this.init();
    }

    protected override gameEnd() {
        for(const id of this.game.playerIds) {
            const hs = this.game.playerData.getItem(id, "unlimitedHighscore")
            if(hs === null) return;
            if(hs < this.currentWave.index) {
                this.game.playerData.setItem(id, "unlimitedHighscore", this.currentWave.index);
                api.sendMessage(id, `You got a new highscore of ${this.currentWave.index + 1}`, { color: colors.green });
            }
        }

        super.gameEnd();
    }
}
Unlimited satisfies SubMap;