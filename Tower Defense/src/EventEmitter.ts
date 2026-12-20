import type * as _ from "@bloxd";
import type { PlayerId, LifeformId } from "@bloxd";
import type { Item } from "./PlayerData";

export type BloxdEvents = {
    tick: [ms: number];
    onClose: [serverIsShuttingDown: boolean];
    onPlayerJoin: [playerId: string,  fromGameReset: boolean];
    onPlayerLeave: [playerId: string,  serverIsShuttingDown: boolean];
    onPlayerJump: [playerId: string];
    onRespawnRequest: [playerId: string];
    playerCommand: [playerId: string,  command: string];
    onPlayerChat: [playerId: _.PlayerId,  chatMessage: string,  channelName?: string];
    onPlayerAttemptChangeBlock: [playerId: _.PlayerId,  x: number,  y: number,  z: number, fromBlock: _.BlockName, toBlock: _.BlockName, droppedItem: _.BlockName, fromBlockInfo: _.MultiBlockInfo, toBlockInfo: _.MultiBlockInfo];
    onPlayerChangeBlock: [playerId: _.PlayerId,  x: number,  y: number,  z: number, fromBlock: _.BlockName, toBlock: _.BlockName, droppedItem: _.BlockName, fromBlockInfo: _.MultiBlockInfo, toBlockInfo: _.MultiBlockInfo,  dropsPrevented: boolean];
    onPlayerDropItem: [playerId: _.PlayerId,  x: number,  y: number,  z: number, itemName: _.ItemName,  itemAmount: number,  fromIdx: number];
    onPlayerPickedUpItem: [playerId: _.PlayerId,  itemName: string,  itemAmount: number, itemEntityId: _.EntityId];
    onPlayerSelectInventorySlot: [playerId: _.PlayerId,  slotIndex: number];
    onBlockStand: [playerId: _.PlayerId,  x: number,  y: number,  z: number, blockName: _.BlockName];
    onBlockStandStart: [playerId: _.PlayerId,  x: number,  y: number,  z: number, blockName: _.BlockName];
    onBlockStandStop: [playerId: _.PlayerId,  x: number,  y: number,  z: number, blockName: _.BlockName];
    onPlayerAttemptCraft: [playerId: _.PlayerId,  itemName: string,  craftingIdx: number,  craftTimes: number];
    onPlayerCraft: [playerId: _.PlayerId,  itemName: string,  craftingIdx: number, recipe: _.RecipesForItem,  craftTimes: number];
    onPlayerAttemptOpenChest: [playerId: _.PlayerId,  x: number,  y: number,  z: number,  isMoonstoneChest: boolean,  isIronChest: boolean];
    onPlayerOpenedChest: [playerId: _.PlayerId,  x: number,  y: number,  z: number,  isMoonstoneChest: boolean,  isIronChest: boolean];
    onPlayerMoveItemOutOfInventory: [playerId: _.PlayerId,  itemName: string,  itemAmount: number,  fromIdx: number,  movementType: string];
    onPlayerMoveInvenItem: [playerId: _.PlayerId,  fromIdx: number,  toStartIdx: number,  toEndIdx: number,  amt: number];
    onPlayerMoveItemIntoIdxs: [playerId: _.PlayerId,  start: number,  end: number,  moveIdx: number,  itemAmount: number];
    onPlayerSwapInvenSlots: [playerId: _.PlayerId,  i: number,  j: number];
    onPlayerMoveInvenItemWithAmt: [playerId: _.PlayerId,  i: number,  j: number,  amt: number];
    onPlayerAttemptAltAction: [playerId: _.PlayerId,  x: number,  y: number,  z: number, block: _.BlockName, targetEId: _.EntityId];
    onPlayerAltAction: [playerId: _.PlayerId,  x: number,  y: number,  z: number, block: _.BlockName, targetEId: _.EntityId];
    onPlayerClick: [playerId: _.PlayerId,  wasAltClick: boolean,  x: number,  y: number,  z: number, block: _.BlockName, targetEId: _.EntityId];
    onPlayerClickUp: [playerId: _.PlayerId,  wasAltClick: boolean,  x: number,  y: number,  z: number, block: _.BlockName, targetEId: _.EntityId];
    onClientOptionUpdated: [playerId: _.PlayerId, option: _.ClientOption,  value: any];
    onMobSettingUpdated: [mobId: _.MobId, setting: _.MobSetting,  value: any];
    onInventoryUpdated: [playerId: _.PlayerId];
    onChestUpdated: [initiatorEId: _.PlayerId,  isMoonstoneChest: boolean,  x: number | null,  y: number | null,  z: number | null];
    onWorldAttemptChangeBlock: [x: number,  y: number,  z: number, fromBlock: _.BlockName, toBlock: _.BlockName,  initiatorDbId: string | null, extraInfo: _.WorldBlockChangedInfo];
    onWorldChangeBlock: [x: number,  y: number,  z: number, fromBlock: _.BlockName, toBlock: _.BlockName,  initiatorDbId: string | null, extraInfo: _.WorldBlockChangedInfo,  dropsPrevented: boolean];
    onCreateBloxdMeshEntity: [eId: _.EntityId,  type: string, initiatorId: _.EntityId];
    onEntityCollision: [eId: _.EntityId, otherEId: _.EntityId];
    onPlayerAttemptSpawnMob: [playerId: _.PlayerId, mobType: _.MobType,  x: number,  y: number,  z: number];
    onWorldAttemptSpawnMob: [mobType: _.MobType,  x: number,  y: number,  z: number];
    onPlayerSpawnMob: [playerId: _.PlayerId, mobId: _.MobId, mobType: _.MobType,  x: number,  y: number,  z: number, mobHerdId: _.MobHerdId,  playSoundOnSpawn: boolean];       
    onWorldSpawnMob: [mobId: _.MobId, mobType: _.MobType,  x: number,  y: number,  z: number, mobHerdId: _.MobHerdId,  playSoundOnSpawn: boolean];
    onWorldAttemptDespawnMob: [mobId: _.MobId];
    onMobDespawned: [mobId: _.MobId];
    onPlayerAttemptSpawnVehicle: [playerId: _.PlayerId, vehicleType: _.MeshEntityVehicleType,  x: number,  y: number,  z: number];
    onWorldAttemptSpawnVehicle: [vehicleType: _.MeshEntityVehicleType,  x: number,  y: number,  z: number];
    onPlayerSpawnVehicle: [playerId: _.PlayerId, vehicleEId: _.EntityId, vehicleType: _.MeshEntityVehicleType,  x: number,  y: number,  z: number];
    onWorldSpawnVehicle: [vehicleEId: _.EntityId, vehicleType: _.MeshEntityVehicleType,  x: number,  y: number,  z: number];
    onVehicleDespawned: [vehicleEId: _.EntityId, vehicleType: _.MeshEntityVehicleType];
    onEntityDeleted: [eId: _.EntityId, entityType: _.EntityType];
    onPlayerAttack: [playerId: string];
    onPlayerDamagingOtherPlayer: [attackingPlayer: _.PlayerId, damagedPlayer: _.PlayerId,  damageDealt: number,  withItem: string, bodyPartHit: _.LifeformBodyPart, damagerDbId: _.PlayerDbId, damageInfo: _.DamageInfo];
    onPlayerDamagingMob: [playerId: _.PlayerId, mobId: _.MobId,  damageDealt: number,  withItem: string, damagerDbId: _.PlayerDbId, damageInfo: _.DamageInfo];
    onMobDamagingPlayer: [attackingMob: _.MobId, damagedPlayer: _.PlayerId,  damageDealt: number,  withItem: string, damageInfo: _.DamageInfo];
    onMobDamagingOtherMob: [attackingMob: _.MobId, damagedMob: _.MobId,  damageDealt: number,  withItem: string, damageInfo: _.DamageInfo];
    onAttemptKillPlayer: [killedPlayer: _.PlayerId, attackingLifeform: _.LifeformId];
    onPlayerKilledOtherPlayer: [attackingPlayer: string,  killedPlayer: string,  damageDealt: number,  withItem: string];
    onMobKilledPlayer: [attackingMob: any,  killedPlayer: any,  damageDealt: any,  withItem: any];
    onPlayerKilledMob: [playerId: _.PlayerId, mobId: _.MobId,  damageDealt: number,  withItem: string];
    onMobKilledOtherMob: [attackingMob: _.MobId, killedMob: _.MobId,  damageDealt: number,  withItem: string];
    onPlayerPotionEffect: [initiatorId: string,  targetId: string,  effectName: "Damage" | "Speed" | "Damage Reduction" | "Invisible" | "Jump Boost" | "Knockback" | "Poisoned" | "Slowness" | "Weakness" | "Cleansed" | "Instant Damage" | "Health Regen" | "Healing Pulse" | "Instant Health" | "Haste" | "Shield" | "Double Jump" | "Heat Resistance" | "Thief" | "X-Ray Vision" | "Mining Yield" | "Brain Rot" | "Aura" | "Wall Climbing" | "Air Walk" | "Pickpocketer" | "Lifesteal" | "Bounciness" | "Blindness" | "Poopy" | "Glowing" | "Night Vision"];
    onPlayerDamagingMeshEntity: [playerId: _.PlayerId, damagedId: _.EntityId,  damageDealt: number,  withItem: string];
    onPlayerBreakMeshEntity: [playerId: _.PlayerId, entityId: _.EntityId];
    onPlayerUsedThrowable: [playerId: _.PlayerId, throwableName: _.ThrowableItem, thrownEntityId: _.EntityId];
    onPlayerThrowableHitTerrain: [playerId: _.PlayerId, throwableName: _.ThrowableItem, thrownEntityId: _.EntityId];
    onTouchscreenActionButton: [playerId: _.PlayerId,  touchDown: boolean];
    onTaskClaimed: [playerId: string,  taskId: any,  isPromoTask: any,  claimedRewards: any];
    onChunkLoaded: [chunkId: string, chunk: _.LoadedChunk,  wasPersistedChunk: boolean];
    onPlayerRequestChunk: [playerId: _.PlayerId,  chunkX: number,  chunkY: number,  chunkZ: number,  chunkId: string];
    onItemDropCreated: [itemEId: _.EntityId,  itemName: string,  itemAmount: number,  x: number,  y: number,  z: number];
    onPlayerStartChargingItem: [playerId: _.PlayerId,  itemName: string];
    onPlayerFinishChargingItem: [playerId: _.PlayerId,  used: boolean,  itemName: string,  duration: number];
    onPlayerAttemptFish: [playerId: _.PlayerId,  rodName: string,  x: number,  y: number,  z: number];
    onPlayerSucceededFishCatch: [playerId: _.PlayerId,  rodName: string,  x: number,  y: number,  z: number, caughtItemName: _.ItemName];
    onPlayerFailedFishCatch: [playerId: _.PlayerId,  rodName: string,  x: number,  y: number,  z: number, caughtItemName: _.ItemName];
    onPlayerFinishQTE: [playerId: _.PlayerId, qteId: _.QTERequestId,  result: boolean];
    onPlayerToggledShopMenu: [playerId: _.PlayerId,  isOpen: boolean];
    onPlayerPlayedEmote: [playerId: _.PlayerId,  emoteId: string];
    onPlayerEnteredVehicle: [playerId: _.PlayerId, vehicleType: _.MeshEntityVehicleType, vehicleEId: _.EntityId];
    onPlayerExitedVehicle: [playerId: _.PlayerId, vehicleType: _.MeshEntityVehicleType, vehicleEId: _.EntityId];
    onPlayerBoughtShopItem: [playerId: _.PlayerId, categoryKey: _.ShopCategoryKey, itemKey: _.ShopItemKey, item: _.BoughtShopItem,  userInput?: string];
    onPlayerPressedButton: [playerId: _.PlayerId,  buttonId: string];
    onPlayerReleasedButton: [playerId: _.PlayerId,  buttonId: string];
    onUiRequestResponded: [playerId: _.PlayerId, id: _.UiRequestId,  response: boolean];
}
export type EventConfig = {
    "enemy-killed": [enemyId: LifeformId, worth: number];
    "enemy-got-through": [enemyId: LifeformId, baseDamage: number];
    "finish-wave": [index: number];
    "start-wave": [];
    "game-end": [];
    "damage-enemy": [enemyId: LifeformId, damage: number];
    "playerdata-update": [playerId: PlayerId, item: Item];
} & {
    [key in keyof BloxdEvents as `bloxd|${key}`]: BloxdEvents[key];
};

export type EventName = keyof EventConfig;
export type EventArguments<T extends EventName> = EventConfig[T];
export type EventCallback<T extends EventName> = (...args: EventArguments<T>) => void;
type EventStorage = Partial<{
    [key in EventName]: EventCallback<key>[]
}>;

export class EventEmitter {
    private storage: EventStorage  = {};

    on<T extends EventName>(event: T, callback: EventCallback<T>, context: any = this) {
        this.storage[event] ??= [];
        this.storage[event].push(callback.bind(context));
    }

    off<T extends EventName>(event: T, callback: EventCallback<T>) {
        const callbacks = this.storage[event];
        if(!callbacks) return;

        this.storage[event] = callbacks.filter(cb => cb !== callback) as EventStorage[T];
    }

    emit<T extends EventName>(event: T, ...args: EventArguments<T>) {
        const callbacks = this.storage[event]
        if(!callbacks) return;

        let lastReturnValue: any;
        for(const cb of callbacks) {
            lastReturnValue = cb(...args);
        }
        return lastReturnValue;
    }
}