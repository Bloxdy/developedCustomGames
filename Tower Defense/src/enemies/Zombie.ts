import { Enemy, EnemyMapPath, SubEnemy } from "./Enemy";
import { TowerGame } from "../game";

export class Zombie extends Enemy {
    static readonly type = "zombie_normal";

    protected readonly type = Zombie.type;
    protected readonly displayName = "Zombie";
    protected readonly showNametag = false;
    protected readonly mobType = "Draugr Zombie";
    protected readonly speed = 3.1;
    protected readonly initialHealth = 5;
    protected readonly baseDamage = 5;
    protected readonly worth = 5;

    constructor(path: EnemyMapPath, game: TowerGame) {
        super(path, game);
        this.init();
    }
};
Zombie satisfies SubEnemy;