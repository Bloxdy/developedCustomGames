import { LifeformId, PlayerId, Pos, OtherEntitySettings, CustomTextStyling } from "@bloxd";
import { TowerGame } from "../game";
import { GameMap, SubMap } from "./Map";
import { ObjectiveManager } from "../ObjectiveManager";
import { colors } from "../constants";
import { debugLog, sayCaptainDialogue } from "../utils";


export class TutorialMap extends GameMap {
    static readonly id = "tutorial";
    static readonly displayName = "Tutorial";
    static readonly gemReward = 100;
    static readonly xpReward = 200;
    static readonly difficulty = 0;

    readonly towerPlaceBlocks = ["Overgrown Jungle Grass Block", "Smooth Stone"] as const;
    protected readonly offset = [ 640, -320, 640 ] as const;
    protected readonly waveData = [
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 1000,
                    amount: 1
                },
                {
                    type: "zombie_normal",
                    spawnAfter: 3000,
                    amount: 1
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_normal",
                    spawnAfter: 1000,
                    spawnDelay: 1000,
                    amount: 4
                }
            ]
        },
        {
            enemies: [
                {
                    type: "zombie_fast",
                    spawnAfter: 1000,
                    spawnDelay: 1000,
                    amount: 2
                },
                {
                    type: "zombie_normal",
                    spawnAfter: 0,
                    spawnDelay: 1000,
                    amount: 4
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
                    type: "easy_boss",
                    spawnAfter: 2000,
                    amount: 1
                }
            ]
        }
    ] as const;
    protected readonly npcData = {
        position: [ 10.5, 0, 1.5],
        direction: 0
    } as const;
    readonly enemyConfig = {
        overrides: { },
        // Make it slightly easier
        healthMult: 0.8
    } as const;
    protected readonly initialBaseHealth = 100;
    protected readonly timeBetweenWaves = 10_000;
    protected readonly waveRewardFactor = 100;
    readonly path = ([
        [5.5, 0, 5.5],
        [15.5, 0, 5.5],
        [21, 0, 9],
        [24.5, 0, 14.5],
        [24.5, 0, 19.5],
        [21, 0, 25],
        [15.5, 0, 28.5],
        [9, 1, 28.5]
    ] as const).map(pos => this.localToGlobalPos(pos));
    readonly playerSpawn = [ 1, 0, 1 ] as const;
    readonly displayName = TutorialMap.displayName;
    readonly id = TutorialMap.id;
    readonly gemReward = TutorialMap.gemReward;
    readonly xpReward = TutorialMap.xpReward;
    readonly initialCoins = 100;

    private objectiveManager: ObjectiveManager | null = null;
    private _canStartWave = false;


    constructor(game: TowerGame, playerCount: number) {
        super(game, playerCount);
        this.init();
        this.spawnNametag("Enemy Spawn", this.path[0], "red");
        this.spawnNametag("Your Base", this.path[this.path.length - 1], "cyan", [{
            str: "Prevent Enemies from getting here!", style: { color: colors.silver }
        }]);
        game.events.on("bloxd|tick", () => this.objectiveManager?.tick());
        game.events.on("finish-wave", index => {
            if(index === 2) {
                sayCaptainDialogue(this.game.playerIds, "The boss is coming! Make sure to place towers along the road to stop it", 5000);
            }
        })
    }

    private nametagIds = new Set<LifeformId>();
    private spawnNametag(text: string, position: Pos, color?: OtherEntitySettings["nameColour"], subtext?: CustomTextStyling) {
        const boxId = api.attemptCreateMeshEntity("Box", {
            width: 0,
            height: 2,
            depth: 0
        }, text);
        if (boxId === null) return;

        this.nametagIds.add(boxId);
        api.setPosition(boxId, position);
        if(color) api.setTargetedPlayerSettingForEveryone(boxId, "nameColour", color, true);
        if(subtext) api.setTargetedPlayerSettingForEveryone(boxId, "nameTagInfo", {
            subtitle: subtext
        }, true);
    }

    override start(playerIds: PlayerId[]) {
        super.start(playerIds);

        const playerId = playerIds[0];
        const npcPos = this.npcData.position;
        this.objectiveManager = new ObjectiveManager([
            {
                type: "arrows",
                position: this.localToGlobalPos([npcPos[0], npcPos[1] + 1.5, npcPos[2]]),
                text: "Buy a tower!",
                onStart: () => {
                    this._canStartWave = false;
                },
                isCompleted: () => {
                    // Completed once the player has a tower in inventory or placed down
                    const hasTower = this.game.towerManager.getPlayerTowerCount(playerId) !== 0;
                    if(hasTower) return true;
                    if(this.game.towerManager.playerHasSpawnItem(playerId)) return true;
                    return false;
                }
            },
            {
                type: "action",
                text: "Place down your tower so that it can reach enemies!",
                isCompleted: () => {
                    // Completed once a player has placed down a tower
                    return Array.from(this.game.towerManager.getPlayerTowers(playerId)).length > 0;
                },
                onCompleted: () =>  {
                    this._canStartWave = true;
                }
            },
            {
                type: "action",
                text: "Place down more towers to defend against more enemies!",
                isCompleted: () => {
                    return Array.from(this.game.towerManager.getPlayerTowers(playerId)).length >= 2;
                },
                onStart: () => {
                    this._canStartWave = false;
                },
                onCompleted: () =>  {
                    this._canStartWave = true;
                },
                autoContinue: false
            },
            {
                type: "action",
                text: "Click on one of your towers to upgrade it!",
                isCompleted: () => {
                    for(const tower of this.game.towerManager.getPlayerTowers(playerId)) {
                        if(tower.levelI > 0) return true;
                    }
                    return false;
                },
                onStart: () => {
                    this._canStartWave = false;
                },
                onCompleted: () => {
                    this._canStartWave = true;
                },
                autoContinue: false
            }
        ], playerId);
    }

    protected override canStartWave() {
        return this._canStartWave;
    }

    protected override endWave() {
        super.endWave();

        if(this.currentWave.index === 0 || this.currentWave.index === 1) {
            this.objectiveManager?.startObjective();
        }
    }

    protected override gameEnd(): void {
        super.gameEnd();
        for(const eId of this.nametagIds) api.deleteMeshEntity(eId);
        // Update tutorial objectives
        if(this.players !== null) {
            const value = this.game.playerData.getItem(this.players[0], "tutorialObjectiveI");
            if(value !== null && value < 1) this.game.playerData.setItem(this.players[0], "tutorialObjectiveI", 1);
        }
    }

    
}
TutorialMap satisfies SubMap;