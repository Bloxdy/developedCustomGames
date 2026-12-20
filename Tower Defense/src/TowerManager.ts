import type { EntityId, PlayerId, Pos, LifeformId, BlockName } from "@bloxd";
import { type Tower, type SubTower, maxLevel, TowerTarget } from "./towers/Tower";
import { colors, TowerType } from "./constants";
import { COINS, debugLog, errorLog, getTowerStatsText, setEntityPose, squaredDistance, style } from "./utils";
import { TowerGame } from "./game";

import { Hunter } from "./towers/Hunter";
import { Minigunner } from "./towers/Minigunner";
import { Archer } from "./towers/Archer";
//import { Fireballer } from "./towers/Fireballer";
import { Butcher } from "./towers/Butcher";
import { Sniper } from "./towers/Sniper";
//import { Knight } from "./towers/Knight";
import { Enemy } from "./enemies/Enemy";


export const towers: Record<TowerType, SubTower> = {
    [Hunter.config.type]: Hunter,
    [Minigunner.config.type]: Minigunner,
    [Sniper.config.type]: Sniper,
    [Archer.config.type]: Archer,
    //[Fireballer.config.type]: Fireballer,
    [Butcher.config.type]: Butcher,
    //[Knight.config.type]: Knight
} as const;

type VisualisationInfo = { position: Pos; canPlace: boolean; } | void;

export class TowerManager {
    private readonly game: TowerGame;
    private readonly totalTowerLimit = 10;
    private currentTowers: Record<LifeformId, Tower> = {};
    private playerTowerCounts: Record<PlayerId, Record<TowerType, number>> = {};
    private readonly spawnItemProp = "__spawn_tower__";
    private readonly spawnItemTokenProp = "__spawn_tower_token__";
    private usedItemTokens = new Set<string>();
    private playerCurrTowerMenu: Record<PlayerId, Tower> = {};
    private playerVisualEntity: Record<PlayerId, EntityId | null> = {};

    constructor(game: TowerGame) {
        this.game = game;
        this.setupShop();
        this.game.events.on("game-end", () => this.endGame());
        this.game.events.on("start-wave", () => {
            for(const key in this.currentTowers) {
                this.currentTowers[key].lastAttackAt = api.now();
            }
        });
        this.game.events.on("bloxd|tick", this.tick, this);
        this.game.events.on("bloxd|onPlayerToggledShopMenu", (playerId, isOpen) => {
            if(!isOpen) return this.onPlayerCloseShop(playerId);
        })
        this.game.events.on("bloxd|onPlayerClick", this.onClick, this);
        this.game.events.on("bloxd|onPlayerBoughtShopItem", this.onBoughtShopItem, this);
    }

    private setupShop() {
        api.configureShopCategory("towers", {
            customTitle: "Towers",
            sortPriority: 99
        });
        api.createShopItem("towers", "info", {
            image: "fa-circle-info",
            canBuy: true,
            customTitle: "Info",
            description: [
                "Buy towers in-match to defend your base against enemies!\nYou can only place ",
                style(`${this.totalTowerLimit}`, colors.green),
                " total towers in a match, and only ", style("5", colors.green), " of a type unless a different limit is specified."
            ],
            sortPriority: 99
        });

        for(const towerType in towers) {
            const { config } = towers[towerType as TowerType];
            api.createShopItem("towers", towerType, {
                image: config.image,
                amount: 1,
                canBuy: false,
                buyButtonText: [ `${config.cost} `, COINS ],
                customTitle: [
                    { str: config.displayName, style: { fontWeight: "bold" } },
                ],
                description: [
                    ...getTowerStatsText(config)
                ],
                hidden: true,
                sortPriority: -config.cost
            });
        }
    }
    initPlayer(playerId: PlayerId) {
        this.initShopForPlayer(playerId);
        this.addVisualisationForPlayer(playerId);
        // Initialise all towers to 0
        this.playerTowerCounts[playerId] = Object.fromEntries(Object.keys(towers).map(type => [type, 0])) as Record<TowerType, number>;
    }
    protected initShopForPlayer(playerId: PlayerId) {
        const towers = this.game.playerData.getItem(playerId, "ownedTowers");
        if(towers === null) return;

        for(const towerType of towers) {
            api.updateShopItemForPlayer(playerId, "towers", towerType, { hidden: false });
        }
    }
    updateShopForPlayer(playerId: PlayerId, coins: number) {
        for(const towerType in towers) {
            const Tower = towers[towerType as TowerType];
            api.updateShopItemForPlayer(playerId, "towers", towerType, { canBuy: coins >= Tower.config.cost });
        }
        this.updateTowerMenu(playerId, this.playerCurrTowerMenu[playerId]);
    }

    private addVisualisationForPlayer(playerId: PlayerId) {
        const entityId = api.attemptCreateMeshEntity("Person", {
            textures: {
                head: "head_1_2",
                skin: "skin_0_12",
                eyebrows: "eyebrows_1_2",
                eyes: "eyes_0_0",
                body: "body_4_3",
                legs: "legs_0_1",
                shoes: "shoes_0_1"
            }
        });
        if(entityId !== null) {
            api.updateEntityNodeMeshAttachment(entityId, "TorsoNode", "BloxdBlock", {
                blockName: "Red Glass",
                size: [5, 0.01, 5]
            }, [0, -0.6, 0]);
            setEntityPose(entityId, {
                ArmRightMesh: { rotation: [0, 0, -90] },
                ArmLeftMesh: { rotation: [0, 0, 90] },
            });
            api.setTargetedPlayerSettingForEveryone(entityId, "canSee", false, true);
        }
        this.playerVisualEntity[playerId] = entityId;
    }
    private updateVisualisation(playerId: PlayerId, info: VisualisationInfo) {
        const eId = this.playerVisualEntity[playerId];
        if(eId === null) return;

        if(!info) {
            api.setOtherEntitySetting(playerId, eId, "canSee", false);
            return;
        }

        const [x,y,z] = info.position;
        api.setPosition(eId, [x + 0.5, y + 1, z + 0.5]);
        api.setOtherEntitySetting(playerId, eId, "canSee", true);
        if(info.canPlace) {
            api.setOtherEntitySettingToDefault(playerId, eId, "overlayColour");
        } else {
            api.setOtherEntitySetting(playerId, eId, "overlayColour", "#ff0000");
        }
    }
    private getVisualisationInfo(playerId: PlayerId): VisualisationInfo {
        const info = api.getPlayerTargetInfo(playerId);
        if(info === null) return;
        const position = info.position;
        const blockName = api.getBlock(position);
        if(blockName === "Air" || blockName === "Invisible Solid") return;

        const heldSlot = api.getSelectedInventorySlotI(playerId);
        const attributes = api.getItemSlot(playerId, heldSlot)?.attributes.customAttributes;
        const towerType = attributes?.[this.spawnItemProp] as TowerType | null;
        if(!towerType || !(towerType in towers)) return;
        if(!this.canPlaceTower(position)) return;

        if(!this.game.map.canPlaceTower(position, blockName)) return { position, canPlace: false };
        const canPlaceResult = towers[towerType].canPlaceTower?.(this.game.map.globalToLocalPos(position), blockName) ?? { result: true };
        if(canPlaceResult.result === false) return { position, canPlace: false };
        return { position, canPlace: true };
    }

    private spawnTower(type: TowerType, position: Pos, ownerId: PlayerId): LifeformId | null {
        try {
            const tower = new towers[type](position, ownerId, this.game);
            this.currentTowers[tower.mobId] = tower;
            return tower.mobId;
        } catch {
            return null;
        }
    }
    private removeTower(id: LifeformId) {
        const tower = this.currentTowers[id];
        try { tower.dispose(); } catch { }
        this.playerTowerCounts[tower.ownerId][tower.config.type]--;
        delete this.currentTowers[id];
    }
    private tick() {
        for(const id in this.currentTowers) {
            // Sanity check
            try {
                if(!api.isAlive(id)) throw "";
            } catch {
                errorLog(`Tower with eId ${id} has no mob anymore! This is horrible! Nooo :(`);
                this.removeTower(id);
                continue;
            }

            const tower = this.currentTowers[id];

            const reachSq = tower.reach**2;
            let closestDist = Infinity;
            let target: TowerTarget = null;
            // Check those closest to the base first
            for(const enemy of this.game.enemyManager.getEnemiesSorted(-1)) {
                if(enemy.modifier !== "default" && !tower.config.detectedModifiers.includes(enemy.modifier)) continue;

                const distance = squaredDistance(tower.position, enemy.currentPosition);
                if(distance > reachSq) continue;

                if(tower.config.targetSelection === undefined || tower.config.targetSelection === "default") {
                    if(distance < closestDist) {
                        target = enemy;
                        closestDist = distance;
                        break;
                    }
                } else if(tower.config.targetSelection === "all-in-reach") {
                    target ??= [];
                    target.push(enemy);
                }
            }

            tower.updateTargetEnemy(target);
            tower.tick();
        }

        for(const playerId of this.game.playerIds) {
            this.updateVisualisation(playerId, this.getVisualisationInfo(playerId));
        }
    }

    private getFreeHotbarSlot(playerId: PlayerId) {
        for(let i = 0; i <= 9; i++) {
            const item = api.getItemSlot(playerId, i);
            if(!item) return i;
        }
        return -1;
    }
    private onBoughtShopItem(playerId: PlayerId, category: string, itemKey: string) {
        if(category === "tower-menu") {
            const tower = this.playerCurrTowerMenu[playerId];
            if(!tower) return;

            if(itemKey === "upgrade") {
                this.game.addCoinsForPlayer(playerId, -tower.nextLevel.cost);
                tower.upgradeLevel();
                this.updateTowerMenu(playerId, tower);
            } else if(itemKey === "sell") {
                this.game.addCoinsForPlayer(playerId, Math.floor(tower.config.cost * 0.8));
                this.removeTower(tower.mobId);
                this.removeTowerShopForPlayer(playerId);
            }
            return;
        }

        if(category === "towers") {
            if(!(itemKey in towers)) return;
            const towerType = itemKey as TowerType;

            const totalTowerCount = Object.values(this.playerTowerCounts[playerId]).reduce((a,b) => a+b, 0);
            if(totalTowerCount >= this.totalTowerLimit) {
                api.sendOverShopInfo(playerId, [
                    style(`You've reached the current limit of ${this.totalTowerLimit} towers per match. You can sell towers to replace them!`, colors.red)
                ]);
                return;
            }
            const limit = towers[towerType].config.placementLimit ?? 5;
            if(this.playerTowerCounts[playerId][towerType] >= limit) {
                api.sendOverShopInfo(playerId, [
                    style(`You've already placed the maximum of ${limit} of this tower!`, colors.red)
                ]);
                return;
            }

            const slotIndex = this.getFreeHotbarSlot(playerId);
            if(slotIndex < 0) {
                api.sendOverShopInfo(playerId, [
                    style("You don't have room in your inventory! Place down your towers first", colors.red)
                ]);
                return;
            }

            this.playerTowerCounts[playerId][towerType]++;
            const { config } = towers[towerType];
            api.setItemSlot(playerId, slotIndex, "Block of Diamond", 1, {
                customDisplayName: `Place ${config.displayName}!`,
                customDescription: "Click on the ground to place a tower",
                customAttributes: {
                    [this.spawnItemProp]: towerType,
                    [this.spawnItemTokenProp]: this.generateSpawnItemToken()
                }
            });
            this.game.addCoinsForPlayer(playerId, -config.cost);
        }
    }

    private generateSpawnItemToken() {
        return Array.from({ length: 8 }, () => String.fromCharCode(Math.floor(Math.random() * 26) + 97)).join("");
    }
    private removeTowerShopForPlayer(playerId: PlayerId) {
        api.resetShopItemForPlayer(playerId, "tower-menu", "upgrade");
        api.resetShopItemForPlayer(playerId, "tower-menu", "sell");
        delete this.playerCurrTowerMenu[playerId];
    }
    private addTowerMenuForPlayer(playerId: PlayerId, tower: Tower) {
        this.playerCurrTowerMenu[playerId] = tower;

        api.configureShopCategoryForPlayer(playerId, "tower-menu", {
            customTitle: tower.config.displayName
        });
        api.createShopItemForPlayer(playerId, "tower-menu", "upgrade", {
            image: tower.config.image,
            customTitle: [
                { str: "Upgrade Level", style: { fontWeight: "bold" } },
            ]
        });
        api.createShopItemForPlayer(playerId, "tower-menu", "sell", {
            image: "Cross",
            customTitle: [
                { str: "Sell Tower", style: { fontWeight: "bold", color: colors.red } },
            ],
            description: "Sell this tower for 80% of its price without any upgrades."
        });
        this.updateTowerMenu(playerId, tower);

        api.openShop(playerId, false, "tower-menu");
    }
    private updateTowerMenu(playerId: PlayerId, tower: Tower | undefined) {
        if(!tower) return;

        const coins = this.game.getPlayerCoins(playerId);
        const level = tower.nextLevel;
        const canUpgrade = tower.levelI < maxLevel - 1;
        const description = [
            "Current Level: ", style(`${tower.levelI + 1}`, colors.green)
        ];
        const tryWrite = (label: string, newVal: number | undefined, val: number, suffix: string = "") => {
            if(newVal === undefined) return;

            if(newVal >= val) {
                description.push(`\n${label}: `, style(`+${newVal - val}` + suffix, colors.green));
            } else {
                description.push(`\n${label}: `, style(`${newVal - val}` + suffix, colors.green));
            }
        };
        if(canUpgrade) {
            tryWrite("Damage", level.damage, tower.damage);
            tryWrite("Reach", level.reach, tower.reach, "m");
            tryWrite("Damage Interval", level.interval, tower.damageInterval, "ms");
        }

        api.updateShopItemForPlayer(playerId, "tower-menu", "upgrade", {
            canBuy: canUpgrade && coins >= level.cost,
            buyButtonText: canUpgrade ? [ `${level.cost} `, COINS ] : "Max Reached",
            description
        });
    }

    private canPlaceTower(position: Pos) {
        const [x,y,z] = position;
        const hasSpace = api.getBlock(x, y + 1, z) === "Air" && api.getBlock(x, y + 2, z) === "Air";
        if(!hasSpace) return false;

        for(const id in this.currentTowers) {
            const pos = this.currentTowers[id].position;
            const towerX = pos[0] | 0;
            const towerZ = pos[2] | 0;

            if(
                (Math.abs(towerX - x) <= 2) &&
                (Math.abs(towerZ - z) <= 2)
             ) return false;
        }

        return true;
    }
    private placeDownTower(playerId: PlayerId, position: Pos, blockName: BlockName) {
        if(blockName === "Air") return;

        const heldSlot = api.getSelectedInventorySlotI(playerId);
        const attributes = api.getItemSlot(playerId, heldSlot)?.attributes.customAttributes;
        if(!attributes) return;
        const towerType = attributes?.[this.spawnItemProp] as TowerType | null;
        const token = attributes?.[this.spawnItemTokenProp] as string;
        if(!towerType || !(towerType in towers)) return;

        if(!this.canPlaceTower(position)) return;
        if(!this.game.map.canPlaceTower(position, blockName)) {
            api.sendMessage(playerId, "You can't place towers here!", { color: colors.red });
            return;
        }

        const canPlaceResult = towers[towerType].canPlaceTower?.(this.game.map.globalToLocalPos(position), blockName) ?? { result: true };
        if(canPlaceResult.result === false) {
            api.sendMessage(playerId,canPlaceResult.reason ?? `You can't place ${towers[towerType].config.displayName}s here.`, { color: colors.red });
            return;
        }

        api.setItemSlot(playerId, heldSlot, "Air");
        this.game.map.setTower(position);
        if(!this.usedItemTokens.has(token)) {
            this.spawnTower(towerType, [position[0] + 0.5, position[1] + 1, position[2] + 0.5], playerId);
            this.usedItemTokens.add(token);
            return;
        } else {
            debugLog("double used token");
            return;
        }
    }

    private onClick(playerId: PlayerId, alt: boolean, x: number, y: number, z: number, blockName: BlockName, eId: LifeformId | null) {
        if(eId !== null && (eId in this.currentTowers)) {
            // Open a shop window when clicking on a tower
            const tower = this.currentTowers[eId];
            if(tower.ownerId === playerId) {
                this.addTowerMenuForPlayer(playerId, tower);
            } else {
                api.sendMessage(playerId, "That isn't your tower!", { color: colors.red });
            }
            return;
        }

        // When being obstructed by any entity, don't place
        if(eId === null && x !== undefined && y !== undefined && z !== undefined) this.placeDownTower(playerId, [x,y,z], blockName);
    }

    private onPlayerCloseShop(playerId: PlayerId) {
        this.removeTowerShopForPlayer(playerId);
    }

    private endGame() {
        for(const mobId in this.currentTowers) {
            this.removeTower(mobId);
        }
    }

    getPlayerTowerCount(playerId: PlayerId) {
        let count = 0;
        for(const type in this.playerTowerCounts[playerId]) {
            count += this.playerTowerCounts[playerId][type as TowerType];
        }

        return count;
    }
    getPlayerTowers(playerId: PlayerId) {
        return Object.values(this.currentTowers).filter(tower => tower.ownerId === playerId);
    }
    playerHasSpawnItem(playerId: PlayerId) {
        for(let i = 0; i <= 9; i++) {
            if(api.getItemSlot(playerId, i)?.attributes?.customAttributes?.[this.spawnItemProp]) return true;
        }
        return false;
    }
}