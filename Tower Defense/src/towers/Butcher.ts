import type { Pos, PlayerId, AnimationSchema  } from "@bloxd";
import { SubTower, Tower } from "./Tower";
import { TowerGame } from "../game";

export class Butcher extends Tower {
    static readonly config = {
        type: "butcher",
        displayName: "Butcher",
        description: "Filet your foes!",
        mobType: "NPC",
        variation: "chef",
        customMobSettings: {
            heldItemName: "Iron Dagger"
        },
        cost: 200,
        gemCost: 200,
        image: "Iron Dagger",
        stats: {
          damage: 2,
          interval: 1000,
          reach: 2.5,
        },
        levelConfig: [
          { cost: 0 },
          {
            interval: 700,
            cost: 100
          },
          {
            damage: 2,
            cost: 400,
          },
          {
            reach: 3.5,
            damage: 3,
            interval: 500,
            cost: 1200
          }
      ],
      detectedModifiers: [],
      targetSelection: "all-in-reach"
    } as const;

    readonly config = Butcher.config;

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
                    },*/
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
                    },*/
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
};
Butcher satisfies SubTower;