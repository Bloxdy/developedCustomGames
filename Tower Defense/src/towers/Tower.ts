import type { PlayerId, MobSetting, MobType, MobVariation, MobSettings, Pos, LifeformId } from "@bloxd";
import { debugLog, errorLog, normalizeVector, squaredDistance, vectorSubtract, vectorToAngle, closestVectorToPolyline } from "../utils";
import { TowerGame } from "../game";
import { TowerType } from "../constants";
import { Enemy, EnemyModifier } from "../enemies/Enemy";

type TowerMobSettings = Partial<MobSettings<MobType>>;
// The Mob Settings that all towers have by default for them to act properly
// (not run around, not attack anyone, etc.)
const baseSettings: TowerMobSettings = {
    baseWalkingSpeed: 0,
    baseRunningSpeed: 0,
    attackRadius: 0,
    attackDamage: 0,
    attackInterval: 0,
    runAwayRadius: 0,
    territoryRadius: 0,
    chaseRadius: 0,
    hostilityRadius: 0,
    idleSound: null,
    attackSound: null,
    secondaryAttackSound: null,
    hurtSound: null,
    maxFollowingRadius: 1000000,
    minFollowingRadius: 0,
    stoppingRadius: 10000000000,
    onDeathItemDrops: []
} as const;

type TowerStats = {
    damage: number;
    interval: number;
    reach: number;
};

// Every level can override a subset of the tower's default stats, and has some cost
type TowerLevel = Partial<TowerStats> & {
    cost: number;
};
/** Level 0 should always be `{ cost: 0 }` */
type LevelConfig = readonly [TowerLevel, TowerLevel, TowerLevel, TowerLevel];
export const maxLevel = 4;

export type TowerConfig = {
    type: TowerType;
    displayName: string;
    description?: string;
    mobType: MobType;
    variation?: MobVariation<MobType>;
    customMobSettings: TowerMobSettings;
    stats: TowerStats;
    cost: number;
    gemCost: number;
    autoOwn?: boolean;
    image: string;
    levelConfig: LevelConfig;
    placementLimit?: number;
    detectedModifiers: Readonly<Exclude<EnemyModifier, "default">[]>;
    targetSelection?: TargetSelectionType;
};
/** Sub-Towers must extend `Tower` as well as have some static properties/methods */
export type SubTower = {
    new (spawnPos: Pos, ownerId: PlayerId, game: TowerGame): Tower;
    config: TowerConfig;
    canPlaceTower?: (position: Pos, blockName: string) => { result: boolean; reason?: string };
};

export type TargetSelectionType = "default" | "all-in-reach";
export type TowerTarget = Enemy | Enemy[] | null;

export abstract class Tower {
    protected readonly game: TowerGame;
    abstract readonly config: TowerConfig;

    lastAttackAt: number;
    protected target: TowerTarget = null;
    protected getTargetEnemy(): Enemy | null {
        // If we have multiple targets, use the center-most one, as it should be a reference point for animations/look direction
        return Array.isArray(this.target) ? this.target[Math.floor(this.target.length / 2)] : this.target;
    }

    readonly position: Pos;
    protected lastHeadingAngle = 0;
    protected baseHeading!: number;
    levelI: number = 0;
    get level() {
        return this.config.levelConfig[this.levelI];
    }
    get nextLevel() {
        return this.config.levelConfig[this.levelI + 1];
    }

    // Stats defined by this.config, overridden by level stats
    damage!: number;
    damageInterval!: number;
    reach!: number;

    mobId!: LifeformId;
    ownerId: PlayerId;

    constructor(
        spawnPos: Pos,
        byPlayer: PlayerId,
        game: TowerGame
    ) {
        this.game = game;
        this.position = spawnPos;
        this.ownerId = byPlayer;
        this.lastAttackAt = api.now();
        this.computeBaseHeading();
    }

    /** Compute the direction towards the closest point on the path to the tower */
    private computeBaseHeading() {
        const path = this.game.map.path;

        const vect = closestVectorToPolyline([this.position[0], this.position[2]], path.map(p => [p[0], p[2]]));
        this.baseHeading = vectorToAngle(vect) - Math.PI;
    }

    /** This method needs to be called in every subclasses constructor after the super call.   
     * The code in here can't be in the constructor because of some technicalities with typescripts `abstract` modifier.
     */
    protected init() {
        this.damage = this.config.stats.damage;
        this.damageInterval = this.config.stats.interval;
        this.reach = this.config.stats.reach;

        // Spawn the mob
        const mobId = api.attemptSpawnMob(this.config.mobType, this.position[0], this.position[1], this.position[2], {
            variation: this.config.variation ?? "default",
            physicsOpts: { collidesEntities: false }
        });
        if(!mobId) {
            throw new Error("Failed to spawn tower");
        }
        this.mobId = mobId;

        // Setup stuff
        api.setTargetedPlayerSettingForEveryone(mobId, "lockHeadToBody", true, true);
        api.setTargetedPlayerSettingForEveryone(mobId, "interactable", true);
        api.setTargetedPlayerSettingForEveryone(mobId, "interactionPrompt", "Upgrade or sell!");
        api.setEntityRotation(mobId, 0, this.baseHeading, 0);
        this.setupMob(this.config.customMobSettings);
    }

    /** Set mob settings, ai state for our mob */
    private setupMob(customSettings: TowerMobSettings) {
        const settings = {
            ...baseSettings,
            ...customSettings
        };
        for(const setting in settings) {
            api.setMobSetting(this.mobId, setting as MobSetting, settings[setting as MobSetting]!);
        }
        api.setMobAiState(this.mobId, "disabled", null);
        this.setMobName();
    }

    private setMobName() {
        api.setMobSetting(this.mobId, "name", `${this.config.displayName} (Lvl. ${this.levelI + 1})`);
    }

    dispose() {
        // Subclasses might additionally clear visual effects here.
        api.killLifeform(this.mobId);
    }

    /** Attempt to increase this tower's level and update stuff accordingly */
    upgradeLevel() {
        if(this.levelI >= maxLevel - 1) return;
        this.levelI++;

        if(this.level.damage !== undefined) this.damage = this.level.damage;
        if(this.level.reach !== undefined) this.reach = this.level.reach;
        if(this.level.interval !== undefined) this.damageInterval = this.level.interval;

        this.setMobName();
    }
    /** Set a new target enemy to look at */
    updateTargetEnemy(enemy: TowerTarget) {
        this.target = enemy;
    }

    tick() {
        this.updateHeading();
        this.updateVisuals();

        if(api.now() - this.lastAttackAt >= this.damageInterval) {
            this.doAttack();
        }

        return true;
    }

    protected doAttack() {
        // `this.target` may be an array of enemies, whereas `enemy` is always the enemy that should be reference point for anims etc
        if(!this.target) return;
        const enemy = this.getTargetEnemy();
        if(!enemy) return;

        this.lastAttackAt = api.now();

        // Damage enemies
        const targets = Array.isArray(this.target) ? this.target : [this.target];
        for(const target of targets) {
            this.game.events.emit("damage-enemy", target.mobId, this.damage);
        }

        // Visualise
        const pos = enemy.currentPosition;
        this.visualiseAttack([pos[0], pos[1] + enemy.shotHeight, pos[2]]);
    }

    private _lastSeenEnemyT = -1;
    /** Follow the target enemy, or go back to the base heading after some time */
    private updateHeading() {
        const target = this.getTargetEnemy();

        // If we don't see an enemy, wait 3s to go back to the base heading for smoother visuals
        if(target === null) {
            if(api.now() - this._lastSeenEnemyT >= 3_000) {
                api.setEntityRotation(this.mobId, 0, this.baseHeading, 0);
                this.lastHeadingAngle = this.baseHeading;
            }
            return;
        }

        // Look at the target
        this._lastSeenEnemyT = api.now();
        const [x, y, z] = vectorSubtract(this.position, target.currentPosition);
        const angle = vectorToAngle([x, z]);
        api.setEntityRotation(this.mobId, 0, angle, 0);
        this.lastHeadingAngle = angle;
    }

    protected updateVisuals() {
        // Subclasses may use this to update visual effects (say, a continous beam from the tower to the target enemy)
    }
    protected visualiseAttack(enemyPos: Pos) {
        // Subclasses can implement visual effects (eg. gunshots) here
    }
};