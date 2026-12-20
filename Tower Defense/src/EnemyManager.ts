import type { LifeformId } from "@bloxd";
import type { MapPath } from "./maps/Map";
import { TowerGame } from "./game";
import type { EnemyType } from "./constants";
import type { Enemy, EnemyMapPath, SubEnemy } from "./enemies/Enemy";
import { Zombie } from "./enemies/Zombie";
import { ZombieBoss } from "./enemies/ZombieBoss";
import { ZombieFast } from "./enemies/ZombieFast";
import { ForestKing } from "./enemies/ForestKing";
import { Skeleton } from "./enemies/Skeleton";
import { ZombieCorrupted } from "./enemies/ZombieCorrupted";
import { squaredDistance } from "./utils";
import { Scorpion } from "./enemies/Scorpion";
import { EasyBoss } from "./enemies/EasyBoss";
import { SkeletonBoss } from "./enemies/SkeletonBoss";


export const enemies: Record<EnemyType, SubEnemy> = {
    [Zombie.type]: Zombie,
    [ZombieFast.type]: ZombieFast,
    [ZombieCorrupted.type]: ZombieCorrupted,
    [ZombieBoss.type]: ZombieBoss,
    [ForestKing.type]: ForestKing,
    [Skeleton.type]: Skeleton,
    [Scorpion.type]: Scorpion,
    [EasyBoss.type]: EasyBoss,
    [SkeletonBoss.type]: SkeletonBoss
};

export class EnemyManager {
    private readonly pathfindIntervalTicks = 3;
    private readonly mapPath: EnemyMapPath;
    private readonly game: TowerGame;
    private tickCounter = 0;
    private currentEnemies: Record<LifeformId, Enemy> = {};

    constructor(path: MapPath, game: TowerGame) {
        const pathSegmentLengths: number[] = [];
        for(let i = 0; i < path.length; i++) {
            if(i === 0) {
                pathSegmentLengths.push(0);
                continue;
            }

            const position = path[i];
            const prevPosition = path[i - 1];
            pathSegmentLengths.push(squaredDistance(position, prevPosition));
        }
        this.mapPath = {
            path,
            pathLengths: pathSegmentLengths
        };

        this.game = game;
        this.game.events.on("damage-enemy", this.onDamage, this);
        this.game.events.on("game-end", this.endGame, this);
        this.game.events.on("bloxd|tick", this.tick, this);
    }

    /**
     * @param dir 1 = ascending; -1 = descending
     */
    *getEnemiesSorted(dir: 1 | -1): Generator<Enemy> {
        const sorted = Object.values(this.currentEnemies).sort((a, b) => dir * (a.getPathProgress() - b.getPathProgress()));
        for(const enemy of sorted) {
            // Make sure we only yield valid enemies, because an enemy may be dead but not yet removed from currentEnemies
            if(enemy.health > 0) yield enemy;
        }
    }

    spawnEnemy(type: EnemyType): LifeformId | null {
        try {
            const enemy = new enemies[type](this.mapPath, this.game);
            this.currentEnemies[enemy.mobId] = enemy;
            return enemy.mobId;
        } catch {
            return null;
        }
    }

    removeEnemy(id: LifeformId, finished: boolean) {
        if(!this.isValid(id)) return;

        this.currentEnemies[id].remove(finished ? "finished" : "killed");
        delete this.currentEnemies[id];
    }

    private tick() {
        if(this.tickCounter++ % this.pathfindIntervalTicks !== 0) return;

        for(const id in this.currentEnemies) {
            if(!this.aliveCheck(id)) continue;

            const mob = this.currentEnemies[id];
            const isFinished = mob.updatePath();
            if(isFinished) this.removeEnemy(id, true);
        }
    }

    private onDamage(id: LifeformId, damage: number) {
        if(!this.isValid(id)) return;

        this.currentEnemies[id].applyDamage(damage);
    }

    private aliveCheck(id: LifeformId) {
        try {
            if(!api.isAlive(id) || (this.currentEnemies[id]?.health <= 0)) throw "";
        } catch {
            this.removeEnemy(id, false);
            return false;
        }

        return true;
    }
    private isValid(id: LifeformId) {
        return id in this.currentEnemies;
    }

    private endGame() {
        for(const mobId in this.currentEnemies) {
            this.currentEnemies[mobId].remove("game-end");
            delete this.currentEnemies[mobId];
        }
    }
}