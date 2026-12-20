import { Enemy, EnemyMapPath, SubEnemy } from "./Enemy";
import { TowerGame } from "../game";

export class ZombieCorrupted extends Enemy {
    static readonly type = "zombie_corrupted";
    static readonly modifier = "armoured";

    protected readonly type = ZombieCorrupted.type;
    override readonly modifier = ZombieCorrupted.modifier;
    protected readonly displayName = "Corrupted Zombie";
    protected readonly showNametag = true;
    protected readonly mobType = "Draugr Zombie";
    protected override readonly mobVariation = "corrupted";
    protected readonly speed = 3.3;
    protected readonly initialHealth = 60;
    protected readonly baseDamage = 30;
    protected readonly worth = 30;

    constructor(path: EnemyMapPath, game: TowerGame) {
        super(path, game);
        this.init();
    }

    protected override setupMob() {
        super.setupMob();
        api.setLifeformScale(this.mobId, 1.1);
    }
};
ZombieCorrupted satisfies SubEnemy;