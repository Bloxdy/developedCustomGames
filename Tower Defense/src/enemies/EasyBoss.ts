import { Enemy, EnemyMapPath, SubEnemy } from "./Enemy";
import { TowerGame } from "../game";

export class EasyBoss extends Enemy {
    static readonly type = "easy_boss";

    protected readonly type = EasyBoss.type;
    protected readonly displayName = "Easy Boss";
    protected readonly showNametag = true;
    protected readonly mobType = "Draugr Zombie";
    protected readonly speed = 2.7;
    protected readonly initialHealth = 80;
    protected readonly baseDamage = 50;
    protected readonly worth = 200;

    constructor(path: EnemyMapPath, game: TowerGame) {
        super(path, game);
        this.init();
    }

    protected override setupMob() {
        super.setupMob();
        api.setLifeformScale(this.mobId, 1.3);
    }
};
EasyBoss satisfies SubEnemy;