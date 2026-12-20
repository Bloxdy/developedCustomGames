import type { LifeformId, Pos, PlayerId, CustomTextStyling, BlockName } from "@bloxd";
import { setTimeout } from "@plugins/helpers";
import { colors, EnemyType, MapId } from "./constants";
import { broadcast, COINS, debugLog, formatTime, parseMapVariation, setRightInfoText, style } from "./utils";
import { EventEmitter } from "./EventEmitter";
import { GameMap } from "./maps/Map";
import { EnemyManager } from "./EnemyManager";
import { TowerManager } from "./TowerManager";
import { PlayerDataManager } from "./PlayerData";
import { GameHandler, GameHandlerObject } from "./GameHandler";
import { MapManager } from "./MapManager";
import { middleTextUpper } from "./middleTextUpper";


type Player = {
    coins: number;
};
type GamePhase = "beforeGame" | "inGame" | "gameFinished";

export class TowerGame extends GameHandlerObject {
    private static instance: TowerGame | null = null;
    static create(players: PlayerId[], variation: string) {
        if(this.instance !== null) throw new Error("There can't be 2 game instances at the same time!");

        return this.instance = new TowerGame(players, variation);
    }
    static getInstance() {
        return this.instance;
    }


    private readonly maxSpectators = 5;
    readonly map: GameMap;
    readonly enemyManager: EnemyManager;
    readonly towerManager: TowerManager;

    private playerCount = 0;
    private players: Record<PlayerId, Player> = {};
    get playerIds() { return Object.keys(this.players) };
    private gamePhase: GamePhase = "beforeGame";
    private startedAt = -1;
    private endGameAt = Infinity;
    private running = true;
    private get playerSpawn() {
        return this.map.localToGlobalPos(this.map.playerSpawn);
    }

    private constructor(players: PlayerId[], variation: string) {
        super();

        this.map = new MapManager(this).create(variation);
        this.enemyManager = new EnemyManager(this.map.path, this);
        this.towerManager = new TowerManager(this);

        this.events.on("enemy-killed", (enemyId, worth) => {
            this.addCoinsEveryone(worth);
        });
        this.events.on("finish-wave", () => debugLog("finnish wave"));
        this.events.on("playerdata-update", (playerId, item) => {
            if(item === "level") this.updatePlayerNametag(playerId);
        });
        this.events.on("bloxd|tick", this.tick, this);
        this.events.on("bloxd|onPlayerJoin", this.addPlayer, this);
        this.events.on("bloxd|onPlayerLeave", this.removePlayer, this);
        this.events.on("bloxd|onRespawnRequest", () => this.playerSpawn);

        for(const player of players) {
            this.addPlayer(player);
        }
    }

    private addPlayer(playerId: PlayerId) {
        if(playerId in this.players) return;

        setTimeout(() => api.setPosition(playerId, this.playerSpawn), 1, playerId);
        this.updatePlayerNametag(playerId);

        this.playerData.initPlayer(playerId);
        if(this.gamePhase !== "beforeGame") {
            this.toSpectator(playerId);
            return;
        }

        this.players[playerId] = {
            coins: this.map.initialCoins
        };
        api.setCurrency(playerId, "coins", {
            amount: this.map.initialCoins,
            icon: "coins",
            iconColour: colors.yellow
        });
        this.updateCoins(playerId);
        this.towerManager.initPlayer(playerId);
        this.playerCount++;
        if(this.playerCount >= this.map.playerCount) this.startGame();
        else middleTextUpper.queue(playerId, "Waiting for players...", 5000);
    }
    private removePlayer(playerId: PlayerId) {
        delete this.players[playerId];
        this.playerData.removePlayer(playerId);
        this.map.removePlayer(playerId);
        this.playerCount = Math.max(0, this.playerCount - 1);
    }

    addCoinsForPlayer(playerId: PlayerId, amount: number) {
        this.players[playerId].coins += amount;
        this.updateCoins(playerId);
    }
    getPlayerCoins(playerId: PlayerId) {
        return this.players[playerId].coins;
    }
    addCoinsEveryone(amount: number) {
        for(const playerId of this.playerIds) {
            this.addCoinsForPlayer(playerId, amount);
        }
    }
    private updateCoins(playerId: PlayerId) {
        const coins = this.players[playerId].coins;
        api.setCurrencyAmount(playerId, "coins", coins);
        api.setClientOption(playerId, "middleTextLower", [
            { str: "Your coins: " },
            style(`${coins} `, colors.green),
            COINS
        ]);
        this.towerManager.updateShopForPlayer(playerId, coins);
    }

    private updatePlayerNametag(playerId: PlayerId) {
        api.setTargetedPlayerSettingForEveryone(playerId, "nameTagInfo", {
            subtitle: [style(`Level ${this.playerData.getItem(playerId, "level") ?? "??"}`, colors.yellow)]
        });
    }

    private startGame() {
        broadcast([style("Starting game!", colors.yellow)], this.playerIds);
        api.setMaxPlayers(1, this.map.playerCount + this.maxSpectators);
        this.gamePhase = "inGame";
        this.startedAt = api.now();

        for(const playerId of this.playerIds) {
            this.playerData.addToItem(playerId, "gamesPlayed", 1);
        }
        this.map.start(this.playerIds);
    }
    endGame() {
        api.broadcastMessage([ style("The game ended. You will go back to the lobby in 10s.", colors.green) ]);
        this.gamePhase = "gameFinished";
        this.endGameAt = api.now() + 10_000;
        this.events.emit("game-end");
    }

    private updateRightInfoText() {
        const text: CustomTextStyling = [
            { str: `${this.map.displayName}\n`, style: { color: colors.yellow, fontSize: "1.3rem", fontWeight: "bold" } }
        ];

        if(this.gamePhase === "beforeGame") {
            text.push({ str: `\nWaiting for players. ${this.playerCount}/${this.map.playerCount}` });
        } else if(this.gamePhase === "inGame") {
            text.push(...this.map.getRightInfoText());
        } else if(this.gamePhase === "gameFinished") {
            text.push({ str: `\nGame ended. Going back to lobby in ${formatTime(this.endGameAt - api.now())}` });
        }

        // Spectators should also see this
        for(const playerId of api.getPlayerIds()) {
            setRightInfoText(playerId, text);
        }
    }
    

    private toSpectator(playerId: PlayerId) {
        api.sendMessage(playerId, "Youre a spectator now!");
        for(const inGamePlayerId of this.playerIds) {
            api.setOtherEntitySetting(inGamePlayerId, playerId, "canSee", false);
        }
        api.setTargetedPlayerSettingForEveryone(playerId, "opacity", 0.5);
    }

    private tick() {
        middleTextUpper.tick();
        if(!this.running) {
            this.updateRightInfoText();
            return;
        }
        if(api.now() >= this.endGameAt) {
            for(const playerId of api.getPlayerIds()) api.matchmakeToVariation(playerId, "default");

            this.endGameAt = Infinity;
            this.running = false;
        }
        if(this.endGameAt !== Infinity) return;
        if((this.playerCount <= 0) && (this.gamePhase !== "beforeGame")) {
            this.endGame();
            return;
        }

        this.updateRightInfoText();
        
    }

    spawnEnemy(enemyType: EnemyType) {
        return this.enemyManager.spawnEnemy(enemyType);
    }
}
TowerGame satisfies GameHandler;