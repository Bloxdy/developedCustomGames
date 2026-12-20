import type { MobType, MobVariation, LifeformId, RecursiveReadonly, Pos, PlayerId, BlockName, CustomTextStyling, StyledText } from "@bloxd";
import { setTimeout } from "@plugins/helpers";
import { colors, EnemyType, MapId } from "../constants";
import { broadcast, COINS, debugLog, DIAMOND, errorLog, formatTime, playGameSound, sayCaptainDialogue, style, vectorAdd, vectorSubtract } from "../utils";
import { TowerGame } from "../game";
import { NPC, NPCManager } from "../NPCManager";
import { EnemyModifier, modifierDisplayNames } from "../enemies/Enemy";
import { enemies } from "../EnemyManager";


export const mapDifficulties: StyledText[] = [
    style("Easy", colors.green),
    style("Normal", colors.darkgreen),
    style("Medium", colors.orange),
    style("Hard", colors.red)
] as const;
export type MapDifficulty = 0 | 1 | 2 | 3;

export type LobbyPad = {
    /** Dont make too big cuz 360 setblockrect limit */
    rect: [Pos, Pos];
    block: BlockName;
};
export type SubMap = {
    new (game: TowerGame, playerCount: number): GameMap;
    id: MapId;
    gemReward: number;
    xpReward: number;
    displayName: string;
    /** Defines where the lobby pads for Solo and Duo, as well as the lobby NPC go */
    lobby?: RecursiveReadonly<{
        pads: [LobbyPad, LobbyPad],
        npc: Omit<NPC, "displayName">
    }>;
    requiredLevels?: number;
    difficulty: MapDifficulty;
};


export type PathNode = Pos;
export type MapPath = RecursiveReadonly<PathNode[]>;
type WaveEnemyData = {
    spawnAfter: number;
    type: EnemyType;
    spawnDelay?: number;
    amount?: number;
}[];
export type WaveData = {
    enemies: WaveEnemyData;
}[];
type CurrentWaveData = {
    running: false;
    index: number;
} | {
    running: true;
    index: number;
    enemyCount: number;
    enemiesKilled: number;
    enemiesToSpawn: WaveEnemyData;
    startTime: number;
};

export type MapEnemyConfig = {
    overrides: Partial<Record<EnemyType, {
        mobType?: MobType;
        mobVariation?: MobVariation<MobType>;
        health?: number;
    }>>;
    speedMult?: number;
    healthMult?: number;
};

export abstract class GameMap {
    protected readonly game: TowerGame;
    protected npcManager!: NPCManager;

    abstract readonly towerPlaceBlocks: RecursiveReadonly<BlockName[]>;
    protected abstract readonly offset: RecursiveReadonly<Pos>;
    /** Defines when which enemies are spawned per wave. Make sure the mob count doesn't exceed bloxd's limit */
    protected abstract readonly waveData: RecursiveReadonly<WaveData>;
    /** Relative position of the NPC *in the map*, not the lobby */
    protected abstract readonly npcData: RecursiveReadonly<{ position: Pos; direction: number; type?: string }>;
    /** Maps can define specific overrides for all or only some enemies, such as making them faster or changing their mob type */
    abstract readonly enemyConfig: MapEnemyConfig;
    protected abstract readonly initialBaseHealth: number;
    protected abstract readonly timeBetweenWaves: number;
    /** Factor that decides how many coins players get for completing a wave */
    protected abstract readonly waveRewardFactor: number;
    /** Absolute positions of nodes the enemies need to collect as they travel from the spawn point to the base */
    abstract readonly path: MapPath;
    /** Relative position */
    abstract readonly playerSpawn: RecursiveReadonly<Pos>;
    abstract readonly initialCoins: number;

    // These should be the same as their respective static properties defined in `SubMap`
    abstract readonly displayName: string;
    abstract readonly id: MapId;
    abstract readonly gemReward: number;
    abstract readonly xpReward: number;

    readonly playerCount: number;
    protected baseHealth!: number;
    protected players: PlayerId[] | null = null;
    protected currentWave: CurrentWaveData = {
        index: -1,
        running: false
    };
    protected nextWaveAt: number = Infinity;

    /** List of modifiers which have already shown up. When a new one shows up, notify the player(s) */
    protected seenModifiers = new Set<EnemyModifier>(["default"]);

    /** This is only used for the NPC position anymore */
    protected blockedPositions = new Set<string>();
    /** Hashes x and z */
    private hashPos(pos: Pos) {
        return `${pos[0] | 0}|${pos[2] | 0}`;
    }
    canPlaceTower(pos: Pos, blockName: BlockName) {
        return this.towerPlaceBlocks.includes(blockName) && !this.blockedPositions.has(this.hashPos(pos));
    }
    setTower(pos: Pos) {
        // Not used anymore
    }

    constructor(game: TowerGame, playerCount: number) {
        this.game = game;
        this.playerCount = playerCount;
        this.game.events.on("bloxd|onPlayerClick", (playerId, alt, x,y,z, block, eId) => {
            if(eId !== null) this.npcManager.onClick(playerId, eId);
        });
        this.game.events.on("bloxd|tick", this.tick, this);
    }

    /** Called after super call, you know the drill */
    init() {
        this.baseHealth = this.initialBaseHealth;

        // Setup NPC
        const npcPos = this.localToGlobalPos(this.npcData.position);
        this.npcManager = new NPCManager([{
            position: npcPos,
            direction: this.npcData.direction,
            type: this.npcData.type ?? "rabbit_aristocrat",
            displayName: "Buy Towers!",
            interactionPrompt: "Get towers to defend your base!",
            onInteract(playerId) { api.openShop(playerId, false, "towers"); }
        }]);
        this.blockedPositions.add(this.hashPos(npcPos));

        // Setup event listeners
        this.game.events.on("enemy-got-through", (_id, baseDamage) => {
            this.baseHealth -= baseDamage;
            this.updateBaseHPText();

            if(this.baseHealth <= 0) {
                this.game.endGame();
                this.giveGameRewards(false);
                return;
            } else {
                this.onEnemyDeath();
            }
        });
        this.game.events.on("enemy-killed", () => {
            this.onEnemyDeath()
        });
        this.game.events.on("game-end", () => {
            this.gameEnd();
        });
    }

    updateBaseHPText() {
        if(!this.players) return;

        // Must be ordered by `frac`, ascending. frac should be within [0.0, 1.0]
        const barColors: { frac: number, color: string }[] = [
            {
                frac: 0.3,
                color: colors.red
            },
            {
                frac: 0.7,
                color: colors.orange
            },
            {
                frac: 1.0,
                color: colors.green
            }
        ] as const;

        const health = Math.max(0, this.baseHealth);
        const healthFrac = health / this.initialBaseHealth;
        const boxCount = 15;
        const greenHealthCount = Math.max(0, Math.floor(healthFrac * boxCount));
        const whiteHealthCount = Math.max(0, boxCount - greenHealthCount);

        // Update healthbar with colored and empty boxes based on HP
        const text = [
            { str: "Base Health: ", style: { fontWeight: "800", fontSize: "1.5rem" } },
            { str: `${health}/${this.initialBaseHealth}`, style: { fontWeight: "bold", fontSize: "1.5rem", color: colors.green } },
            { str: " HP\n" },
            style("▰".repeat(greenHealthCount), barColors.find(c => c.frac >= healthFrac)?.color ?? colors.green),
            { str: "▱".repeat(whiteHealthCount) }
        ];
        // Spectators should also see this, so show it to all players
        for(const player of api.getPlayerIds()) {
            api.setClientOption(player, "middleTextTop", text);
        }
    }

    localToGlobalPos(pos: RecursiveReadonly<Pos>) {
        return vectorAdd(this.offset, pos);
    }
    globalToLocalPos(pos: RecursiveReadonly<Pos>) {
        return vectorSubtract(pos, this.offset);
    }

    start(playerIds: PlayerId[]) {
        this.players = playerIds;
        this.nextWaveAt = api.now() + 15_000;
        for(const playerId of playerIds) {
            api.setPosition(playerId, this.localToGlobalPos(this.playerSpawn as Pos));
        }
        this.updateBaseHPText();
    }
    removePlayer(playerId: PlayerId) {
        if(!this.players) return;

        this.players = this.players?.filter(id => id !== playerId);
    }

    private tick() {
        this.npcManager.tick();

        // Try to start a new wave
        if(!this.currentWave.running && this.canStartWave()) {
            if(api.now() >= this.nextWaveAt) this.startWave();
            return;
        }

        this.updateWave();
    }

    onEnemyDeath() {
        if(!this.currentWave.running) return;
        this.currentWave.enemiesKilled++;
    }

    getRightInfoText(): CustomTextStyling {
        if(!this.currentWave.running) {
            return [
                { str: `\nWave ${this.currentWave.index + 2} starting in ${formatTime(this.nextWaveAt - api.now())}` }
            ];
        } else {
            return [
                { str: `\nWave: ${this.currentWave.index + 1}` },
                { str: `\nEnemies left: ${this.currentWave.enemyCount - this.currentWave.enemiesKilled}/${this.currentWave.enemyCount}`},
                { str: `\nElapsed time: ${formatTime(api.now() - this.currentWave.startTime)}`}
            ];
        }
    }

    protected canStartWave() {
        // Subclasses may override this
        return true;
    }
    /** Start next wave */
    protected startWave() {
        if(this.currentWave.running) {
            errorLog("Attemped to spawn wave while previous wasn't over.");
            return false;
        }

        this.game.events.emit("start-wave");

        this.currentWave.index++;
        if(this.currentWave.index >= this.waveData.length) return false;

        broadcast([ style(`Starting Wave ${this.currentWave.index + 1}`, colors.green) ], this.players!);

        const wave = this.waveData[this.currentWave.index];
        const enemyCount = wave.enemies.reduce((prev, current) => prev + (current.amount ?? 1), 0);
        this.currentWave = {
            running: true,
            index: this.currentWave.index,
            enemyCount: enemyCount,
            enemiesKilled: 0,
            // Sort chronologically, so removing spawned enemies is easier
            enemiesToSpawn: wave.enemies.toSorted((a, b) => a.spawnAfter - b.spawnAfter),
            startTime: api.now()
        };
    }
    protected endWave() {
        api.broadcastMessage([ style(`Wave ${this.currentWave.index + 1} Ended`, colors.green) ]);
        this.game.events.emit("finish-wave", this.currentWave.index);

        // Give wave rewards
        const reward = Math.floor(this.waveRewardFactor * (1 + this.currentWave.index/2) / this.playerCount);
        this.game.addCoinsEveryone(reward);
        broadcast([
            style(`+${reward}`, colors.yellow), COINS, style(" for completing the wave!", colors.yellow)
        ], this.players!);
        playGameSound("exp_collect", null);

        // Maybe end game
        if(this.currentWave.index >= this.waveData.length - 1) {
            this.giveGameRewards(true);
            this.game.endGame();
        }

        this.currentWave = {
            running: false,
            index: this.currentWave.index
        };
        this.nextWaveAt = api.now() + this.timeBetweenWaves;

        // Setup next wave, notify players of new enemy modifiers
        const nextWave = this.waveData[this.currentWave.index + 1];
        if(!nextWave) return;
        for(const { type } of nextWave.enemies) {
            const modifier = enemies[type].modifier ?? "default";
            if(this.seenModifiers.has(modifier)) continue;
            this.seenModifiers.add(modifier);

            setTimeout(() => {
                sayCaptainDialogue(this.game.playerIds, `${modifierDisplayNames[modifier]} Enemies are coming... Make sure you have the right towers to defend against them!`, 10000);
            }, 2000);
        }
    }
    /** Spawn enemies, possibly end wave */
    protected updateWave() {
        if(!this.currentWave.running) return;
        if(this.currentWave.enemiesKilled >= this.currentWave.enemyCount) {
            this.endWave();
            return;
        }

        const { enemiesToSpawn, startTime } = this.currentWave;
        const currTime = api.now() - startTime;

        // Spawn batches of enemies
        let enemiesCount = 0;
        for(const enemy of enemiesToSpawn) {
            if(currTime < enemy.spawnAfter) continue;

            for(let i = 0; i < (enemy.amount ?? 1); i++) {
                setTimeout(() => {
                    const id = this.game.spawnEnemy(enemy.type);
                    if(id === null && this.currentWave.running) this.currentWave.enemiesKilled++;
                }, (enemy.spawnDelay ?? 500) * i);
            }

            enemiesCount++;
        }

        // Removed spawned "batches"
        enemiesToSpawn.splice(0, enemiesCount);
    }

    protected giveGameRewards(won: boolean) {
        // This is some bullshit don't even look at it
        if(this.players === null) return;

        const waveCount = this.waveData.length;
        const infinite = waveCount === Infinity;
        const waveI = this.currentWave.index;
        if(won) {
            broadcast([{ str: `You completed the map! Congrats!`, style: { color: colors.yellow, fontWeight: "bold" } }], this.players);
            playGameSound("exp_levelup", null);
        } else {
            broadcast([{ str: `You survived ${waveI}${infinite ? "" : "/" + waveCount} Waves!`, style: { color: colors.yellow, fontWeight: "bold" } }], this.players);
        }

        const gemReward = infinite ? this.gemReward * waveI : won ? this.gemReward : Math.floor(this.gemReward * 0.5 * (waveI / waveCount));
        const xpReward = infinite ? this.xpReward * waveI : won ? this.xpReward : Math.floor(this.xpReward * (waveI / waveCount) * 0.5);

        for(const playerId of this.players) {
            api.sendMessage(playerId, [
                { str: `+${gemReward}`, style: { color: colors.yellow } }, DIAMOND,
                { str: " gems!", style: { color: colors.yellow } }
            ]);
            api.sendMessage(playerId, [
                { str: `+${xpReward} XP!`, style: { color: colors.green } }
            ]);
            this.game.playerData.addToItem(playerId, "gems", gemReward);
            this.game.playerData.addToItem(playerId, "experience", xpReward);
        }
    }

    protected gameEnd() {
        this.npcManager.dispose();
    }
}