import type { Pos, MobSetting, MobType, MobVariation, LifeformId, MobSettings } from "@bloxd";
import { clamp, debugLog, errorLog, squaredDistance } from "../utils";
import type { MapEnemyConfig, MapPath, PathNode } from "../maps/Map";
import { TowerGame } from "../game";
import { colors, EnemyType, MapId } from "../constants";

type EnemyMobSettings = Partial<MobSettings<MobType>>;
// The Mob Settings that all enemies have by default for them to act properly
// (not attack players, actually follow the path, etc.)
const baseSettings: EnemyMobSettings = {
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
    maxFollowingRadius: 0,
    minFollowingRadius: 0,
    stoppingRadius: 0,
    onDeathItemDrops: []
};

// Enemies with modifiers can only be attacked by specific towers
export type EnemyModifier = "default" | "armoured";
export const modifierDisplayNames: Record<EnemyModifier, string> = {
    default: "Normal",
    armoured: "Armoured"
};

// How close an enemy needs to be to a node for it to count as "reached".
// The path logic is explained in detail later
const pathNodeReachMargin = {
    min: 0.5,
    max: 1.5
} as const;
export type EnemyMapPath = {
    path: MapPath;
    pathLengths: number[];
};

export type SubEnemy = {
    new (path: EnemyMapPath, game: TowerGame): Enemy;
    type: EnemyType;
    modifier?: EnemyModifier;
};

export abstract class Enemy {
    protected readonly game: TowerGame;

    // These are properties that subclasses override.   
    // Properties marked with "abstract" have to be defined, the others have a default value

    /** Unique identifier for this enemy type */
    protected abstract readonly type: EnemyType;
    protected abstract readonly displayName: string;
    /** Whether to show the nametag over a mob.
     * Recommended to be true for bosses or similar
     */
    protected abstract readonly showNametag: boolean;
    protected abstract readonly mobType: MobType;
    protected readonly mobVariation?: MobVariation<MobType>;
    protected abstract readonly speed: number;
    protected abstract readonly initialHealth: number;
    /** How much of the base's health is taken away if the enemy gets through */
    protected abstract readonly baseDamage: number;
    /** Coins the player gets on death of this enemy */
    protected abstract readonly worth: number;
    /** Enemies with modifiers can only be attacked by specific towers */
    readonly modifier: EnemyModifier = "default";
    /** Optional height to adjust where the shots of towers are aimed at */
    readonly shotHeight: number = 1.5;

    health!: number;
    mobId!: LifeformId;
    currentPosition!: Readonly<Pos>;

    /** A set of positions that define the path this enemy has to go along */
    protected readonly path: MapPath;
    /** Precomputed squared distances between path node positions */
    protected readonly pathLengths: number[];
    /** How far along the path this enemy currently is.   
     * Defined as the index of the path node it's headed to, minus the % of the way it still has to go.   
     * E.g.: The enemy is headed towards node `5`, and is 80% of the way there, pathProgress would be 5 - 0.2 = 4.8
     */
    protected pathProgress = 0;
    protected currentPathIndex = 0;
    /** Current node that has already been reached */
    protected get currPathNode(): Readonly<PathNode> {
        return this.path[this.currentPathIndex]
    };
    /** Path node which the enemy is headed towards */
    protected get nextPathNode(): Readonly<PathNode | null> {
        return this.path[this.currentPathIndex + 1];
    }

    /** Map-specific overrides, such as speed, health, mob type */
    protected readonly mapOverrides: MapEnemyConfig;

    constructor(
        path: EnemyMapPath,
        game: TowerGame
    ) {
        this.game = game;
        this.mapOverrides = this.game.map.enemyConfig;

        this.path = path.path;
        this.pathLengths = path.pathLengths;
    }

    /** This method needs to be called in every subclasses constructor after the super call.   
     * The code in here can't be in the constructor because of some technicalities with typescripts `abstract` modifier.
     */
    protected init() {
        const pos = this.currPathNode;
        const mapOverrides = this.mapOverrides.overrides[this.type];

        // Spawn the mob
        const mobId = api.attemptSpawnMob(mapOverrides?.mobType ?? this.mobType, pos[0], pos[1], pos[2], {
            physicsOpts: { collidesEntities: false },
            variation: mapOverrides?.mobVariation ?? this.mobVariation ?? "default"
        });
        if(!mobId) {
            throw new Error("Failed to spawn enemy");
        }

        // Some more important stuffs
        this.mobId = mobId;
        this.health = mapOverrides?.health ?? Math.floor(this.initialHealth * (this.mapOverrides.healthMult ?? 1));
        this.currentPosition = pos;

        this.applyModifiers();
        this.setupMob();
        this.updateMobTarget();
    }

    protected applyModifiers() {
        // Apply potential visual changes based on the enemy modifier
        if(this.modifier === "armoured") {
            api.updateEntityNodeMeshAttachment(
                this.mobId,
                "TorsoNode",
                "BloxdBlock",
                { blockName: "Iron Chestplate", size: 0.25 },
                [0, 2, 0]
            );
        }
    }

    /** Set mob settings, health and other entity settings for our mob */
    protected setupMob() {
        const id = this.mobId;
        for(const setting in baseSettings) {
            api.setMobSetting(id, setting as MobSetting, baseSettings[setting as MobSetting]!);
        }

        const speedMult = this.mapOverrides.speedMult ?? 1;
        api.setMobSetting(id, "baseWalkingSpeed", this.speed * speedMult);
        api.setMobSetting(id, "baseRunningSpeed", this.speed * speedMult);
        api.setMobSetting(id, "onDeathItemDrops", []);
        api.setMobSetting(id, "maxHealth", this.health);
        api.setHealth(id, this.health);
        api.setTargetedPlayerSettingForEveryone(id, "nameTagInfo", {
            content: [ this.showNametag ? this.displayName : "     " ],
            backgroundColor: "transparent",
            healthbar: { display: "always",height: "20" }
        }, true);
    }


    /**
     * Update the entity's pathfinding
     * @returns Whether this enemy reached the end of the path
     */
    updatePath() {
        let isReached = false;
        const target = this.nextPathNode;
        if(!target) {
            errorLog("updatePath called without target node. This shouldn't happen");
            return true;
        }

        // Check whether we reached our target node
        const pos = api.getPosition(this.mobId);
        this.currentPosition = pos;
        const distance = squaredDistance(target, pos);
        // TODO: this forumla is temporary, prob needs better one at some point (never)
        const margin = clamp(pathNodeReachMargin.min * this.speed**2/9, pathNodeReachMargin.min, pathNodeReachMargin.max);
        if(distance <= margin) isReached = true;

        // Update the path progress, and set a new target node if we've reached our previous one
        if(isReached) {
            this.currentPathIndex++;
            if(this.currentPathIndex >= this.path.length - 1 || !this.nextPathNode) {
                return true;
            }

            this.computePathProgress(squaredDistance(this.nextPathNode, pos));
        } else {
            this.computePathProgress(distance);
        }

        // Make the mob walk towards the (potentially) new path position
        this.updateMobTarget();
        return false;
    }

    /** Update the path progress based on the SQUARED distance to the next node */
    protected computePathProgress(distance: number) {
        const index = this.currentPathIndex + 1;
        // Since we use the squared distance, the progress isn't actually accurate to the property description
        // But since the progress is only used for ordering, which the squaring preserves, it doesn't matter
        this.pathProgress = index - Math.min(1, distance / this.pathLengths[index]);
    }

    /** How far along the path this enemy currently is.   
     * Defined as the index of the path node it's headed to, minus the % of the way it still has to go.   
     * E.g.: The enemy is headed towards node `5`, and is 80% of the way there, pathProgress would be 5 - 0.2 = 4.8
     */
    getPathProgress() {
        return this.pathProgress;
    }

    /**
     * Set our mob's pathfinding target. Expects nextPathNode to be defined
     */
    protected updateMobTarget() {
        api.setMobAiState(this.mobId, "walkingToPosition", { pos: this.nextPathNode!.slice() as Pos });
    }

    /** Remove this Enemy.
     * Emits events based on the type of removal
     */
    remove(type: "finished" | "killed" | "game-end") {
        if(type === "finished") {
            this.game.events.emit("enemy-got-through", this.mobId, this.baseDamage);
        } else if(type === "killed") {
            this.game.events.emit("enemy-killed", this.mobId, this.worth);
        }

        try { api.killLifeform(this.mobId); } catch { }
    }

    /** Apply damage to the enemy. This will never kill it */
    applyDamage(amount: number) {
        this.health = Math.floor( this.health - amount);
        // We use real health changes here (for the health bar visualisation)
        // But since this callback may be called from anywhere inside a tick, we don't
        // actually kill our mob to prevent errors
        if(this.health > 0) api.setHealth(this.mobId, this.health);
    }
}