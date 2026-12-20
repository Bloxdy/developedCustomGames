import { Enemy, EnemyMapPath, SubEnemy } from "./Enemy";
import { TowerGame } from "../game";
import { colors } from "../constants";

export class ZombieFast extends Enemy {
    static readonly type = "zombie_fast";

    protected readonly type = ZombieFast.type;
    protected readonly displayName = "Fast Zombie";
    protected readonly showNametag = false;
    protected readonly mobType = "Draugr Zombie";
    protected readonly speed = 4;
    protected readonly initialHealth = 5;
    protected readonly baseDamage = 10;
    protected readonly worth = 5;
    override readonly shotHeight = 1.2;

    constructor(path: EnemyMapPath, game: TowerGame) {
        super(path, game);
        this.init();
    }

    protected override setupMob() {
        super.setupMob();
        api.setLifeformScale(this.mobId, 0.8);
        api.setTargetedPlayerSettingForEveryone(this.mobId, "overlayColour", "#6abce2");
        // TODO: funny animation here?
    }
};
ZombieFast satisfies SubEnemy;