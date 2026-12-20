import { Enemy, EnemyMapPath, SubEnemy } from "./Enemy";
import { TowerGame } from "../game";

export class ForestKing extends Enemy {
    static readonly type = "forest_king";

    protected readonly type = ForestKing.type;
    protected readonly displayName = "Forest King";
    protected readonly showNametag = true;
    protected readonly mobType = "Tiki Terror";
    protected readonly speed = 2.7;
    protected readonly initialHealth = 100;
    protected readonly baseDamage = 60;
    protected readonly worth = 400;

    constructor(path: EnemyMapPath, game: TowerGame) {
        super(path, game);
        this.init();
    }
};
ForestKing satisfies SubEnemy;