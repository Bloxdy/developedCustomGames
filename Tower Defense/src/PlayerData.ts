import type { PlayerId } from "@bloxd";
import { debugLog, errorLog } from "./utils";
import { towers } from "./TowerManager";
import { EventEmitter } from "./EventEmitter";

type PossibleItemValue = string | number | any[];
type Config = Record<string, PossibleItemValue>;

const playerDataDefaults = {
    gamesPlayed: 0,
    gems: 0,
    experience: 0,
    level: 0,
    ownedTowers: Object.values(towers).filter(tower => tower.config.autoOwn === true).map(tower => tower.config.type),
    tutorialObjectiveI: 0,
    unlimitedHighscore: -1,
    __tempStringProperty: ""
} satisfies Config;

export type Item = keyof typeof playerDataDefaults;
type ItemValue<TItem extends Item = Item> = typeof playerDataDefaults[TItem];
type PlayerData = {
    [key in Item]: ItemValue<key>;
};

export class PlayerDataManager {
    private readonly databasePrefix = "tower-game-data-";
    private getDbKey(item: Item) { return this.databasePrefix + item }

    private playerData: Record<PlayerId, PlayerData> = {};
    private events: EventEmitter;

    constructor(events: EventEmitter) {
        this.events = events;
        for(const id of api.getPlayerIds()) this.initPlayer(id);
    }

    initPlayer(playerId: PlayerId) {
        if(playerId in this.playerData) return;

        const playerData = this.loadPlayerData(playerId);
        this.playerData[playerId] = playerData;
    }
    removePlayer(playerId: PlayerId) {
        delete this.playerData[playerId];
    }

    /**
     * Gets all of a player's player data
     */
    getPlayerData(playerId: PlayerId): PlayerData | null {
        if(!(playerId in this.playerData)) return null;

        return this.playerData[playerId];
    }
    /**
     * Gets an item's value for a player
     */
    getItem<TItem extends Item>(playerId: PlayerId, item: TItem): ItemValue<TItem> | null {
        if(!(playerId in this.playerData)) return null;

        return this.playerData[playerId][item];
    }
    /**
     * Sets an item's value for a player, and updates the database
     */
    setItem<TItem extends Item>(playerId: PlayerId, item: TItem, value: ItemValue<TItem>, targetObj?: Partial<PlayerData>, silent: boolean = false) {
        if(!targetObj && !(playerId in this.playerData)) return;
        targetObj ??= this.playerData[playerId];
        if(value === targetObj[item]) return;

        let dbValue: string;
        if(typeof value === "string") {
            dbValue = value;
        } else if(typeof value === "number") {
            dbValue = value.toString();
        } else if(Array.isArray(value)) {
            dbValue = JSON.stringify(value);
        } else throw new Error("impossible");

        (targetObj[item] as ItemValue<TItem>) = value;
        this.setDbValue(playerId, item, dbValue);

        if(!silent) this.events.emit("playerdata-update", playerId, item);
    }
    /**
     * Add some amount to a player's player data. Only use this for items with numerical values
     */
    addToItem(playerId: PlayerId, item: Item, amount: number) {
        if(!(playerId in this.playerData)) return;

        const value = this.playerData[playerId][item] as number;
        this.setItem(playerId, item, value + amount);
    }


    /**
     * Loads all of a player's player data from the database, filling in defaults if needed
     */
    private loadPlayerData(playerId: PlayerId): PlayerData {
        const playerData: Partial<PlayerData> = {};

        for(const key in playerDataDefaults) {
            const item = key as Item;
            const value = this.getDbValue(playerId, item);
            const defaultVal = playerDataDefaults[item];

            if(value === null) {
                this.setItem(playerId, item, defaultVal, playerData, true);
            } else {
                if(typeof defaultVal === "string") {
                    (playerData[item] as typeof defaultVal) = value as string;
                } else if(typeof defaultVal === "number") {
                    (playerData[item] as typeof defaultVal)= Number(value);
                } else if(typeof value === "string" && Array.isArray(playerDataDefaults[item])) {
                    try {
                        playerData[item] = JSON.parse(value);
                    } catch {
                        errorLog(`Failed to parse playerdata item ${item} for ${playerId}.`);
                        this.setItem(playerId, item, defaultVal, playerData, true);
                    }
                }/* else if(type === "boolean") {
                    playerData[item] = value === "true";
                }*/
            }
        }

        debugLog(JSON.stringify(playerData));
        return playerData as PlayerData;
    }
    private loadPlayerDataItem<TItem extends Item>(playerData: Partial<PlayerData>, item: TItem, value: string) {

    }

    /**
     * Retrieves one item's value from the database
     */
    private getDbValue(playerId: PlayerId, item: Item) {
        return api.getPlayerDbValue(playerId, this.getDbKey(item));
    }
    /**
     * Stores one item's value in the database
     */
    private setDbValue(playerId: PlayerId, item: Item, value: ItemValue) {
        return api.setPlayerDbValue(playerId, this.getDbKey(item), value.toString());
    }
}