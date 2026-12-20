import { Enemy, EnemyMapPath, SubEnemy } from "./Enemy";
import { TowerGame } from "../game";

export class Scorpion extends Enemy {
    static readonly type = "scorpion";

    protected readonly type = Scorpion.type;
    protected readonly displayName = "Scorpion";
    protected readonly showNametag = false;
    protected readonly mobType = "Scorpion";
    protected readonly speed = 3.4;
    protected readonly initialHealth = 35;
    protected readonly baseDamage = 25;
    protected readonly worth = 30;
    override readonly shotHeight = 0.5;

    constructor(path: EnemyMapPath, game: TowerGame) {
        super(path, game);
        this.init();
    }
};
Scorpion satisfies SubEnemy;