import type { Pos } from "@bloxd";
import { colors, type MapId, mapIds, MODE } from "./constants";
import { TowerGame } from "./game"
import { GameHandler } from "./GameHandler";
import { Lobby } from "./lobby";
import { BloxdEvents } from "./EventEmitter";

const isValidVariation = (variation: string): boolean => {
    if(variation === "default") return true;

    const split = variation.split("-");
    if(split.length !== 2) return false;
    if(!/^\d+$/.test(split[1])) return false;
    if(!mapIds.includes(split[0] as MapId)) return false;

    return true;
};
const rawVariation = api.getVariation();
const variation = isValidVariation(rawVariation) ? rawVariation : "default";
const players = api.getPlayerIds();

let gameHandler: GameHandler;
if(variation === "default") {
    gameHandler = Lobby;
} else {
    gameHandler = TowerGame;
}

gameHandler.create(players, variation);
if(MODE === "DEV") {
    (globalThis as any).game = gameHandler.getInstance();
}

// Custom callback system
// When you use a new eventName with `gameHandlerObject.events.on("bloxd|{{eventName}}", callback)` that hasn't been used before elsewhere, make sure to add it to this array.
// If you don't want to do that, simply use the array of all callbacks from the comment below, but this may be worse for performance
// Also note that with this system, you can only use callbacks that allow `void` as a return value (i.e. all except "playerCommand" currently).
// Those need to be used like a normal callback

//const usedBloxdEventNames = ["tick","onClose","onPlayerJoin","onPlayerLeave","onPlayerJump","onRespawnRequest","onPlayerChat","onPlayerAttemptChangeBlock","onPlayerChangeBlock","onPlayerDropItem","onPlayerPickedUpItem","onPlayerSelectInventorySlot","onBlockStand","onBlockStandStart","onBlockStandStop","onPlayerAttemptCraft","onPlayerCraft","onPlayerAttemptOpenChest","onPlayerOpenedChest","onPlayerMoveItemOutOfInventory","onPlayerMoveInvenItem","onPlayerMoveItemIntoIdxs","onPlayerSwapInvenSlots","onPlayerMoveInvenItemWithAmt","onPlayerAttemptAltAction","onPlayerAltAction","onPlayerClick","onPlayerClickUp","onClientOptionUpdated","onMobSettingUpdated","onInventoryUpdated","onChestUpdated","onWorldAttemptChangeBlock","onWorldChangeBlock","onCreateBloxdMeshEntity","onEntityCollision","onPlayerAttemptSpawnMob","onWorldAttemptSpawnMob","onPlayerSpawnMob","onWorldSpawnMob","onWorldAttemptDespawnMob","onMobDespawned","onPlayerAttemptSpawnVehicle","onWorldAttemptSpawnVehicle","onPlayerSpawnVehicle","onWorldSpawnVehicle","onVehicleDespawned","onEntityDeleted","onPlayerAttack","onPlayerDamagingOtherPlayer","onPlayerDamagingMob","onMobDamagingPlayer","onMobDamagingOtherMob","onAttemptKillPlayer","onPlayerKilledOtherPlayer","onMobKilledPlayer","onPlayerKilledMob","onMobKilledOtherMob","onPlayerPotionEffect","onPlayerDamagingMeshEntity","onPlayerBreakMeshEntity","onPlayerUsedThrowable","onPlayerThrowableHitTerrain","onTouchscreenActionButton","onTaskClaimed","onChunkLoaded","onPlayerRequestChunk","onItemDropCreated","onPlayerStartChargingItem","onPlayerFinishChargingItem","onPlayerAttemptFish","onPlayerSucceededFishCatch","onPlayerFailedFishCatch","onPlayerFinishQTE","onPlayerToggledShopMenu","onPlayerPlayedEmote","onPlayerEnteredVehicle","onPlayerExitedVehicle","onPlayerBoughtShopItem","onPlayerPressedButton","onPlayerReleasedButton","onUiRequestResponded"] as const;
const usedBloxdEventNames = ["tick", "onPlayerJoin", "onPlayerLeave", "onRespawnRequest", "onPlayerDamagingMob", "onPlayerDamagingOtherPlayer", "onBlockStandStart", "onPlayerBoughtShopItem", "onPlayerToggledShopMenu", "onRespawnRequest", "onPlayerClick", "onUiRequestResponded"] as const satisfies (keyof BloxdEvents)[];

for(const callbackName of usedBloxdEventNames) {
    globalThis[callbackName] = (...args: any[]) => {
        return gameHandler.getInstance()?.events.emit(`bloxd|${callbackName}`, ...args as any);
    }
}


// Periodic messages
const bhubMsgEvery = 120 * 20;
const tipEvery = 60 * 20;
const tips: string[] = [
    "Spread out your towers along the path!",
    "Towers like Butcher are most effective at the beginning of the enemy path!",
    "Play Unlimited Mode and try to improve your highscore!",
    "I don't know what to put here :/"
];
let _tickCounter = 0;
gameHandler.getInstance()?.events.on("bloxd|tick", () => {
    if(_tickCounter % bhubMsgEvery === 0) api.broadcastMessage([
        { str: "Check out " },
        // +'s to bypass bloxd's chat filter
        { str: "h+t+t+p+s+:+/+/+b+l+o+x+d+h+u+b+.+c+o+m+/".replaceAll("+",""), style: { color: "#61f3ff", fontWeight: "bold" } },
        { str: "\nAn unofficial social hub for bloxd" }
    ]);

    if(_tickCounter % tipEvery === 0) api.broadcastMessage(`Tip: ${tips[Math.floor(Math.random() * tips.length)]}`, { color: colors.yellow });
    _tickCounter++;
});