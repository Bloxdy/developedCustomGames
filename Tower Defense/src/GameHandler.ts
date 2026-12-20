import type { Pos, PlayerId, LifeformId, BlockName } from "@bloxd";
import { setTimeout } from "@plugins/helpers";
import { EventEmitter } from "./EventEmitter";
import { PlayerDataManager } from "./PlayerData";
import { debugLog, getXPForLevel, style } from "./utils";
import { colors } from "./constants";

// Game Handler setup based on variation
export abstract class GameHandlerObject {
    readonly events = new EventEmitter();
    readonly playerData = new PlayerDataManager(this.events);

    constructor() {
        // Level logic is shared between lobby and game
        const checkLevelup = (playerId: PlayerId) => {
            const level = this.playerData.getItem(playerId, "level")! as number;
            const xp = this.playerData.getItem(playerId, "experience")!;
            const requiredXP = getXPForLevel(level + 1);

            if(xp >= requiredXP) {
                api.sendMessage(playerId, `You leveled up! You're now Level ${level + 1}`, { color: colors.green });
                this.playerData.setItem(playerId, "experience", xp - requiredXP, undefined, true);
                this.playerData.setItem(playerId, "level", level + 1);
                checkLevelup(playerId);
            }
        };

        this.events.on("playerdata-update", (playerId, item) => {
            if(item === "experience") {
                checkLevelup(playerId);
            }
            this.updateLeaderboardValues(playerId);
        });
        // Basic setup for any player
        this.events.on("bloxd|onPlayerJoin", playerId => {
            api.setClientOptions(playerId, {
                useFullInventory: false,
                canChange: false,
                cantChangeError: "",
                cantBreakError: "",
                cantBuildError: "",
                autoRespawn: true
            });
            api.setClientOption(playerId, "lobbyLeaderboardInfo", {
                player: { displayName: "Player", sortPriority: 3 },
                level: { displayName: "Level", sortPriority: 0 },
                highscore: { displayName: "Unlimited Highscore", sortPriority: 1 },
                gems: { displayName: "Gems", sortPriority: 2 },
            });
            setTimeout(() => this.updateLeaderboardValues(playerId), 500, playerId);

            api.clearInventory(playerId);
        });
        this.events.on("bloxd|onPlayerDamagingMob", () => "preventDamage");
        this.events.on("bloxd|onPlayerDamagingOtherPlayer", () => "preventDamage");
    }

    private updateLeaderboardValues(id: PlayerId) {
        const level = this.playerData.getItem(id, "level");
        const highscore = this.playerData.getItem(id, "unlimitedHighscore") ?? -1;
        const gems = this.playerData.getItem(id, "gems");

        api.setTargetedPlayerSettingForEveryone(id, "lobbyLeaderboardValues", {
            player: api.getEntityName(id),
            level: level ?? "??",
            highscore: highscore + 1,
            gems: gems ?? "??"
        });
    }
};
export interface GameHandler {
    create(playerIds: PlayerId[], variation?: string): GameHandlerObject;
    getInstance(): GameHandlerObject | null;
};