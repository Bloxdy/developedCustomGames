import type { RecursiveReadonly, CustomTextStyling, PlayerId, Pos, BlockName, LifeformId } from "@bloxd";
import { setTimeout } from "@plugins/helpers";
import { colors, LOBBY_POS, mapIds, SHOP_NPC_POS, TowerType, TUTORIAL_NPC_POS, type MapId } from "./constants";
import { forceLoadChunk } from "@plugins/helpers";
import { maps } from "./MapManager";
import { debugLog, DIAMOND, getCenterofLowHigh, getRectLowHigh, getTowerStatsText, getXPForLevel, setRightInfoText, style, vectorAdd, writeMapVariation } from "./utils";
import { towers } from "./TowerManager";
import { NPC, NPCManager } from "./NPCManager";
import { GameHandler, GameHandlerObject } from "./GameHandler";
import { ObjectiveManager } from "./ObjectiveManager";
import { LobbyPad, mapDifficulties, SubMap } from "./maps/Map";
import { middleTextUpper } from "./middleTextUpper";

/** Handles placing lobby pads, as well as the queue mechanism for players standing on them */
class MapQueues {
    private readonly lobby: Lobby;
    private pads: {
        low: Pos;
        high: Pos;
        mapId: MapId;
        playerCount: 1 | 2;
    }[] = [];
    private queues: Partial<Record<MapId, Set<PlayerId>>> = {};
    private playerQueues: Record<PlayerId, MapId> = {};

    constructor(lobby: Lobby) {
        this.lobby = lobby;
    }

    registerMap(map: SubMap) {
        const { pads } = map.lobby!;

        this._registerMap(map.id, pads[0], 1);
        this._registerMap(map.id, pads[1], 2);
    }
    private _registerMap(mapId: MapId, pad: RecursiveReadonly<LobbyPad>, playerCount: 1 | 2) {
        // What the fuck did i even write here...
        const padGlobal = pad.rect.map(pos => this.lobby.localToGlobalPos(pos)) as [Pos, Pos];
        const { low, high } = getRectLowHigh(padGlobal);
        this.pads.push({ low, high, mapId, playerCount });

        const center = getCenterofLowHigh(low, high);
        const nametagId = api.attemptCreateMeshEntity(
            "Box",
            { width: 0, height: 2.5, depth: 0 }
        );
        if(nametagId !== null) {
            api.setPosition(nametagId, center);
            const solo = playerCount === 1;
            api.setTargetedPlayerSettingForEveryone(nametagId, "nameTagInfo", {
                content: [`Play ${solo ? "Solo" : "Duos"}!`],
                subtitle: solo ? undefined : [ style("Play with a friend!", colors.cyan) ]
            });
        }
        
        // Place the lobby pad
        for (let x = low[0]; x <= high[0]; x += 32) {
            for (let y = low[1]; y <= high[1]; y += 32) {
                for (let z = low[2]; z <= high[2]; z += 32) {
                    forceLoadChunk(x, y, z, () => {
                        const endX = Math.min(x + 31, high[0]);
                        const endY = Math.min(y + 31, high[1]);
                        const endZ = Math.min(z + 31, high[2]);

                        api.setBlockRect([x, y, z], [endX, endY, endZ], pad.block);
                    });
                }
            }
        }
    }

    queue(playerId: PlayerId, mapId: MapId, mapPlayerCount: number) {
        // "Silently" remove the player from the current queue, as to avoid visual weirdness with the middleTextLower being unset and set again
        this.removePlayer(playerId, true);

        // Queue into the new map
        this.playerQueues[playerId] = mapId;
        this.queues[mapId] ??= new Set();
        this.queues[mapId].add(playerId);

        const playerCount = this.queues[mapId].size;
        const { displayName } = maps[mapId];
        const playerCountText = mapPlayerCount === 1 ? "Solo" : "Duos";
        api.setClientOption(playerId, "middleTextLower", [ style(`Queueing for ${displayName} - ${playerCountText}. ${playerCount}/${mapPlayerCount} Players`, colors.yellow)]);

        // Start playing if there are enough players
        if(playerCount === mapPlayerCount) {
            const playerArray = [];
            for(const playerId of this.queues[mapId]) {
                playerArray.push(playerId);
                this.removePlayer(playerId);
            }
            this.lobby.playGame(playerArray, mapId, mapPlayerCount);
            this.queues[mapId] = new Set();
        }
    }

    removePlayer(playerId: PlayerId, silent: boolean = false) {
        const mapId = this.playerQueues[playerId];
        this.queues[mapId]?.delete(playerId);
        delete this.playerQueues[playerId];

        if(!silent) {
            api.setClientOptionToDefault(playerId, "middleTextLower");
        }
    }

    onBlockStandStart(playerId: PlayerId, x: number, y: number, z: number) {
        const playerLevel = this.lobby.playerData.getItem(playerId, "level");
        if(playerLevel === null) return;

        // If a player is standing on a pad, attempt to queue into that map
        for(const pad of this.pads) {
            const { low, high, mapId: mapId, playerCount } = pad;
            const { requiredLevels = 0, displayName } = maps[mapId];
            if(!api.isInsideRect([x, y, z], low, high)) continue;

            if(requiredLevels > playerLevel) {
                const neededLevels = requiredLevels - playerLevel;
                api.setClientOption(playerId, "middleTextLower", [
                    style("You need ", colors.red),
                    style(`${neededLevels}`, colors.green),
                    style(` more level${neededLevels === 1 ? "" : "s"} to play ${displayName}. Play easier maps first!`, colors.red)
                ]);
            } else {
                this.queue(playerId, mapId, playerCount);
            }

            return;
        }

        this.removePlayer(playerId);
    }
}

export class Lobby extends GameHandlerObject {
    private static instance: Lobby | null = null;
    static create(players: PlayerId[]) {
        if(this.instance !== null) throw new Error("There can't be 2 instances at the same time!");

        return this.instance = new Lobby(players);
    }
    static getInstance() {
        return this.instance;
    }

    private readonly offset: Pos = LOBBY_POS;
    private readonly spawnPosition: Pos = [6, 6, 6];
    private playerConfig: Record<PlayerId, {
        objectives: ObjectiveManager | null;
        id: PlayerId;
    }> = {};

    private readonly mapQueues: MapQueues;
    private readonly npcManager = new NPCManager("lobby");

    private constructor(players: PlayerId[]) {
        super();

        this.mapQueues = new MapQueues(this);

        // Setup callbacks
        this.events.on("playerdata-update", (playerId, item) => {
            if(item === "gems") this.updateGems(playerId);
            if(item === "level") this.updatePlayerNametag(playerId);

            // This may cause sidebar to be updated too many times but should be fine
            this.updateRightInfoText(playerId);
        });
        this.events.on("bloxd|tick", this.tick, this);
        this.events.on("bloxd|onPlayerJoin", this.addPlayer, this);
        this.events.on("bloxd|onPlayerLeave", this.removePlayer, this);
        this.events.on("bloxd|onBlockStandStart", this.onBlockStandStart, this);
        this.events.on("bloxd|onPlayerBoughtShopItem", this.onBoughtShopItem, this);
        this.events.on("bloxd|onPlayerToggledShopMenu", this.onToggledShop, this);
        this.events.on("bloxd|onRespawnRequest", this.onRespawnRequest, this);
        this.events.on("bloxd|onPlayerClick", (playerId, alt, x,y,z, block, eId) => {
            if(eId !== null) this.npcManager.onClick(playerId, eId);
        });
        this.events.on("bloxd|onUiRequestResponded", this.onUIRequest, this);

        this.initMaps();
        this.setupShop();
        for(const playerId of players) this.addPlayer(playerId);

        const id = api.attemptCreateMeshEntity("Box", { width: 0, height: 2, depth: 0 });
        if(id !== null) {
            api.setPosition(id, -20.5, -315, 6.5);
            api.setTargetedPlayerSettingForEveryone(id, "nameTagInfo", {
                content: [
                    { str: "More maps coming soon™!", style: { color: colors.yellow, /*fontSize: "1.5rem", fontWeight: "bold"*/ } }
                ]
            });
        }
    }

    playGame(playerIds: PlayerId[], mapId: MapId, playerCount?: number) {
        for(const playerId of playerIds) api.matchmakeToVariation(playerId, writeMapVariation(mapId, playerCount));
    }

    startTutorial(playerId: PlayerId) {
        this.playGame([playerId], "tutorial");
    }

    private getOwnedTowers(playerId: PlayerId) {
        return new Set(this.playerData.getItem(playerId, "ownedTowers"));
    }
    private setOwnedTowers(playerId: PlayerId, owned: Set<TowerType>) {
        this.playerData.setItem(playerId, "ownedTowers", Array.from(owned));
    }

    private updatePlayerNametag(playerId: PlayerId) {
        api.setTargetedPlayerSettingForEveryone(playerId, "nameTagInfo", {
            subtitle: [style(`Level ${this.playerData.getItem(playerId, "level") ?? "??"}`, colors.yellow)]
        });
    }
    private _tutorialSkipUIRequests = new Set<number>();
    addPlayer(playerId: PlayerId) {
        debugLog(this.playerConfig.toString());
        if(playerId in this.playerConfig) return;

        this.playerData.initPlayer(playerId);

        // Objectives
        const objectiveIndex = this.playerData.getItem(playerId, "tutorialObjectiveI")!;
        this.playerConfig[playerId] = {
            id: playerId,
            objectives: new ObjectiveManager([
                {
                    type: "arrows",
                    position: vectorAdd(this.offset, [TUTORIAL_NPC_POS[0], TUTORIAL_NPC_POS[1] + 1.5, TUTORIAL_NPC_POS[2]]),
                    text: "Learn how to play the game!",
                    isCompleted: () => {
                        return false;
                    },
                    onCompleted: () => {
                        this.playGame([playerId], "tutorial");
                    }
                },
                {
                    type: "arrows",
                    position: vectorAdd(this.offset, [SHOP_NPC_POS[0], SHOP_NPC_POS[1] + 1.5, SHOP_NPC_POS[2]]),
                    text: "Use your gems to buy new towers!",
                    isCompleted: () => {
                        return this.getOwnedTowers(playerId).size >= 2;
                    },
                    onCompleted: () => {
                        middleTextUpper.queue(playerId, [
                            style("Well done! Now try to beat other maps to unlock more towers, gems and XP!", colors.green)
                        ], 5000);
                        this.playerData.setItem(playerId, "tutorialObjectiveI", 2);
                    }
                }
            ], playerId, objectiveIndex)
        };
        setTimeout(() => {
            if(objectiveIndex === 0) {
                // Option to skip tutorial, unused for now

                //const id = api.addUiRequest(playerId, { type: "standard", title: "Skip Tutorial? Not recommended if you're new." });
                //this._tutorialSkipUIRequests.add(id);
            }
        }, 3000, playerId);

        // Gems
        api.setCurrency(playerId, "gems", {
            icon: "Diamond",
            amount: this.playerData.getItem(playerId, "gems")!
        });
        this.updateGems(playerId);

        this.updatePlayerNametag(playerId);

        // Other stuff
        this.updateRightInfoText(playerId);
        const pos = this.localToGlobalPos(this.spawnPosition);
        api.setPosition(playerId, [pos[0] + 0.5, pos[1], pos[2] + 0.5]);
        api.setCameraDirection(playerId, [1, 0, 0]);
    }
    removePlayer(playerId: PlayerId) {
        this.playerData.removePlayer(playerId);
        delete this.playerConfig[playerId];
        this.mapQueues.removePlayer(playerId, true);
    }

    onUIRequest(playerId: PlayerId, reqId: number, response: boolean) {
        // Option to skip tutorial, unused for now
        if(response === false || !this._tutorialSkipUIRequests.has(reqId)) return;

        this._tutorialSkipUIRequests.delete(reqId);
        this.playerConfig[playerId]?.objectives?.finish();
        this.playerData.setItem(playerId, "tutorialObjectiveI", 2);
    }

    private setupShop() {
        api.configureShopCategory("tower-shop", {
            customTitle: "Buy Towers",
            sortPriority: 99
        });
        api.createShopItem("tower-shop", "info", {
            image: "fa-circle-info",
            canBuy: true,
            customTitle: "Info",
            description: [
                "Use ", DIAMOND, " gems to buy towers that will be available in matches!"
            ],
            sortPriority: 99
        });

        for(const towerType in towers) {
            const { config } = towers[towerType as TowerType];

            api.createShopItem("tower-shop", towerType, {
                image: config.image,
                canBuy: false,
                buyButtonText: [ `${config.gemCost}`, DIAMOND ],
                customTitle: config.displayName,
                description: [
                    (config.description === undefined) ? "" : { str: `${config.description}\n`, style: { fontStyle: "italic" } },
                   ...getTowerStatsText(config)
                ],
                sortPriority: -config.gemCost
            });
        }
    }
    private updateShopForPlayer(playerId: PlayerId, gems: number) {
        const ownedTowers = this.getOwnedTowers(playerId);

        for(const key in towers) {
            const towerType = key as TowerType;
            const { config: stats } = towers[towerType as TowerType];
            const owned = ownedTowers.has(towerType);

            api.updateShopItemForPlayer(playerId, "tower-shop", towerType, {
                buyButtonText: owned ? "Owned" : [ `${stats.gemCost}`, DIAMOND ],
                canBuy: owned || gems >= stats.gemCost
            });
        }
    }

    updateGems(playerId: PlayerId) {
        const gems = Number(this.playerData.getItem(playerId, "gems")!);

        api.setCurrencyAmount(playerId, "gems", gems);
        this.updateShopForPlayer(playerId, gems);
    }
    private updateRightInfoText(playerId: PlayerId) {
        const playerData = this.playerData.getPlayerData(playerId);
        if(!playerData) {
            setRightInfoText(playerId, "Something went wrong :(");
            return;
        }

        const text: CustomTextStyling = [
            { str: "Tower Defense\n", style: { color: colors.yellow, fontSize: "1.3rem", fontWeight: "bold" } },
            style("\nGames Played: ", colors.silver), style(playerData?.["gamesPlayed"].toString() ?? "--", colors.green),
            style("\nGems: ", colors.cyan), style(playerData["gems"].toString() ?? "--", colors.green), DIAMOND,
            style("\nLevel: ", colors.yellow), style(playerData.level.toString(), colors.green),
            style("\nXP: ", colors.gold), style(`${playerData.experience}/${getXPForLevel(playerData.level + 1)}`, colors.green),
            style("\nUnlimited Highscore: ", colors.purple), style(`${playerData.unlimitedHighscore + 1}`, colors.green), style(" Waves", colors.green)
        ];

        setRightInfoText(playerId, text);
    }

    /** Setup the lobby pads, NPCs and shop items for all maps */
    private initMaps() {
        const npcs: NPC[] = [];

        for(const key in maps) {
            const mapId = key as MapId;
            const map = maps[mapId];
            if(map.lobby === undefined) continue;

            this.mapQueues.registerMap(map);

            // NPCs
            const category = `shop-info-${map.id}`;
            api.configureShopCategory(category, {
                customTitle: map.displayName
            });
            api.createShopItem(category, "info", {
                image: "fa-circle-info",
                customTitle: map.displayName,
                description: [
                    " - Difficulty: ", mapDifficulties[map.difficulty],
                    "\n - Levels required: ", style(`${map.requiredLevels ?? 0}`, colors.yellow),
                    "\n - Reward: ", style(`${map.xpReward} XP`, colors.green), ", ", DIAMOND, ` ${map.gemReward} gems${map.id === "unlimited" ? " per wave" : ""}`
                ],
                hidden: true
            });

            npcs.push({
                ...map.lobby.npc,
                position: vectorAdd(this.offset, map.lobby.npc.position),
                displayName: map.displayName,
                onInteract: (playerId) => {
                    api.updateShopItemForPlayer(playerId, category, "info", { hidden: false });
                    api.openShop(playerId, false, category);
                }
            });
        }

        this.npcManager.addNPCS(npcs);
    }

    onBlockStandStart(playerId: PlayerId, x: number, y: number, z: number) {
        this.mapQueues.onBlockStandStart(playerId, x, y, z);
    }

    onBoughtShopItem(playerId: PlayerId, category: string, itemKey: string) {
        if(category === "tower-shop") {
            if(!(itemKey in towers)) return;
            const towerType = itemKey as TowerType;

            const owned = this.getOwnedTowers(playerId);
            if(owned.has(towerType)) {
                // Shouldn't happen
                return;
            }

            const { config: stats } = towers[towerType];
            this.playerData.addToItem(playerId, "gems", -(stats.gemCost ?? 0));

            owned.add(towerType);
            this.setOwnedTowers(playerId, owned);
            this.updateShopForPlayer(playerId, this.playerData.getItem(playerId, "gems")!);
            api.sendOverShopInfo(playerId, `You bought ${stats.displayName}!`);
            return;
        }
    }

    onToggledShop(playerId: PlayerId, isOpen: boolean): void {
        if(isOpen) return;

        for(const mapId in maps) {
            if(maps[mapId as MapId].lobby === undefined) continue;
            api.updateShopItemForPlayer(playerId, `shop-info-${mapId}`, "info", { hidden: true });
        }
    }

    onRespawnRequest(playerId: PlayerId) {
        return this.localToGlobalPos(this.spawnPosition);
    }

    tick() {
        middleTextUpper.tick();
        this.npcManager.tick();
        for(const playerId in this.playerConfig) this.playerConfig[playerId].objectives?.tick();
    }

    onClick(playerId: PlayerId, alt: boolean, x: number, y: number, z: number, targetEId: LifeformId | null) {
        this.npcManager.onClick(playerId, targetEId);
    }

    localToGlobalPos(pos: Readonly<Pos>) {
        return vectorAdd(this.offset, pos);
    }
}
Lobby satisfies GameHandler;