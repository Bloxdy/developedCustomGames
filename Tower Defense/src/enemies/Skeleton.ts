import { Enemy, EnemyMapPath, SubEnemy } from "./Enemy";
import { TowerGame } from "../game";

export class Skeleton extends Enemy {
    static readonly type = "skeleton";

    protected readonly type = Skeleton.type;
    protected readonly displayName = "Skeleton";
    protected readonly showNametag = false;
    protected readonly mobType = "Draugr Skeleton";
    protected readonly speed = 3;
    protected readonly initialHealth = 20;
    protected readonly baseDamage = 10;
    protected readonly worth = 10;

    constructor(path: EnemyMapPath, game: TowerGame) {
        super(path, game);
        this.init();
    }
};
Skeleton satisfies SubEnemy;