import { Enemy, EnemyMapPath, SubEnemy } from "./Enemy";
import { TowerGame } from "../game";

export class ZombieBoss extends Enemy {
    static readonly type = "zombie_boss";
    static readonly modifier = "armoured";

    protected readonly type = ZombieBoss.type;
    override readonly modifier = ZombieBoss.modifier;
    protected readonly displayName = "Zombie Boss";
    protected readonly showNametag = true;
    protected readonly mobType = "Draugr Zombie";
    protected readonly speed = 2.8;
    protected readonly initialHealth = 400;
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
ZombieBoss satisfies SubEnemy;