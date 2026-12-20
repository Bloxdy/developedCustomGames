import { Enemy, EnemyMapPath, SubEnemy } from "./Enemy";
import { TowerGame } from "../game";

export class SkeletonBoss extends Enemy {
    static readonly type = "skeleton_boss";
    static readonly modifier = "armoured";

    protected readonly type = SkeletonBoss.type;
    override readonly modifier = SkeletonBoss.modifier;
    protected readonly displayName = "Skeleton Boss";
    protected readonly showNametag = true;
    protected readonly mobType = "Draugr Skeleton";
    protected readonly speed = 3;
    protected readonly initialHealth = 600;
    protected readonly baseDamage = 100;
    protected readonly worth = 400;

    constructor(path: EnemyMapPath, game: TowerGame) {
        super(path, game);
        this.init();
    }

    protected override setupMob() {
        super.setupMob();
        api.setLifeformScale(this.mobId, 1.3);
    }
};
SkeletonBoss satisfies SubEnemy;