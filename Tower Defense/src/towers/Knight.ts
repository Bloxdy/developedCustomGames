/*import type { Pos, PlayerId, AnimationSchema  } from "@bloxd";
import { SubTower, Tower } from "./Tower";
import { TowerGame } from "../game";

export class Knight extends Tower {
    static readonly config = {
        type: "knight",
        displayName: "Knight",
        mobType: "NPC",
        variation: "default",
        customMobSettings: {
            heldItemName: "Iron Sword",
            armour: {
                Helmet: { itemName: "Iron Helmet"},
                Chestplate: { itemName: "Iron Chestplate"},
                Gauntlets: { itemName: "Iron Gauntlets"},
                Leggings: { itemName: "Iron Leggings"},
                Boots: { itemName: "Iron Boots" }
            }
        },
        cost: 10,
        gemCost: 100,
        image: "Iron Sword",
        stats: {
          damage: 3,
          interval: 500,
          reach: 3,
        },
        levelConfig: [
          { damage: 1, cost: 0 },
          { damage: 1.2, cost: 10 },
          { damage: 1.5, cost: 10 },
          { damage: 1.75, cost: 10 }
      ]
    } as const;

    readonly config = Knight.config;

    private animationSchema: AnimationSchema = {
        animationDurationMs: 500,
        loop: "hold-on-last-frame",
        nodeAnimations: {
            "ArmRightMesh": {
                  "timeline": [
                    {
                      "timeFraction": 0,
                      "rotation": {
                        "point": [
                          0,
                          0,
                          0
                        ],
                        "lerpMode": "linear"
                      }
                    },
                    /*{
                      "timeFraction": 0.25,
                      "rotation": {
                        "point": [
                          -0.4,
                          0,
                          0
                        ],
                        "lerpMode": "linear"
                      }
                    },/
                    {
                      "timeFraction": 0.5,
                      "rotation": {
                        "point": [
                          -Math.PI / 4,
                          0,
                          Math.PI/8
                        ],
                        "lerpMode": "linear"
                      }
                    },
                    /*{
                      "timeFraction": 0.75,
                      "rotation": {
                        "point": [
                          0,
                          0,
                          -0.3
                        ],
                        "lerpMode": "linear"
                      }
                    },/
                    {
                      "timeFraction": 1,
                      "rotation": {
                        "point": [
                          0,
                          0,
                          0
                        ],
                        "lerpMode": "linear"
                      }
                    }
                  ]
                }
        }
    };

    constructor(spawnPos: Pos, ownerId: PlayerId, game: TowerGame) {
        super(spawnPos, ownerId, game);
        this.init();
    }

    protected override visualiseAttack(enemyPos: Pos) {
        api.animateEntity(this.mobId, this.animationSchema);
    }

    protected override updateVisuals() {
        
    }
};
Knight satisfies SubTower;*/