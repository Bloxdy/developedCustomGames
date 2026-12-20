import type { PlayerId, Pos, LifeformId, BlockbenchAnimationSchema } from "@bloxd";
import { LOBBY_POS, SHOP_NPC_POS, TUTORIAL_NPC_POS } from "./constants";
import { debugLog, errorLog, squaredDistance, vectorAdd, vectorSubtract, vectorToAngle } from "./utils";
import { Lobby } from "./lobby";


const waveAnimation: BlockbenchAnimationSchema = {
    loop: false,
    animation_length: 2.75,
    bones: {
        TorsoNode: {
            rotation: {
                "0.0": {
                    post: [0, 0, 0],
                    lerp_mode: "catmullrom"
                },
                .25: {
                    post: [0, 0, 0],
                    lerp_mode: "catmullrom"
                },
                .5: {
                    post: [0, 0, -12.5],
                    lerp_mode: "catmullrom"
                },
                2.25: {
                    post: [0, 0, -12.5],
                    lerp_mode: "catmullrom"
                },
                2.75: {
                    post: [0, 0, 0],
                    lerp_mode: "catmullrom"
                }
            }
        },
        ArmLeftMesh: {
            rotation: {
                .25: {
                    post: [0, 0, 0],
                    lerp_mode: "catmullrom"
                },
                .5: {
                    post: [-7.5, 0, 15],
                    lerp_mode: "catmullrom"
                },
                1.75: {
                    post: [-13.0477, -.3624, 13.3571],
                    lerp_mode: "catmullrom"
                },
                2.25: {
                    post: [-7.4929, -.3262, 12.5214],
                    lerp_mode: "catmullrom"
                },
                2.75: {
                    post: [0, 0, 0],
                    lerp_mode: "catmullrom"
                }
            }
        },
        ArmRightMesh: {
            rotation: {
                "0.0": {
                    post: [0, 0, 0],
                    lerp_mode: "catmullrom"
                },
                .5: {
                    post: [180, 0, 45],
                    lerp_mode: "catmullrom"
                },
                .75: {
                    post: [180, 0, 17.5],
                    lerp_mode: "catmullrom"
                },
                "1.0": {
                    post: [180, 0, 45],
                    lerp_mode: "catmullrom"
                },
                1.25: {
                    post: [180, 0, 17.5],
                    lerp_mode: "catmullrom"
                },
                1.5: {
                    post: [180, 0, 45],
                    lerp_mode: "catmullrom"
                },
                1.75: {
                    post: [180, 0, 17.5],
                    lerp_mode: "catmullrom"
                },
                "2.0": {
                    post: [180, 0, 45],
                    lerp_mode: "catmullrom"
                },
                2.25: {
                    post: [179, 0, 17.5],
                    lerp_mode: "catmullrom"
                },
                2.75: {
                    post: [0, 0, 0],
                    lerp_mode: "catmullrom"
                }
            }
        }
    }
};


type InteractCallback = (playerId: PlayerId) => void;
export type NPC = {
    /** Absolute world position of the npc */
    position: Readonly<Pos>;
    /** head texture of entity */
    type: string;
    /** Facing direction of the entity. must be within [0, 2 + Math.PI] */
    direction: number;
    displayName: string;
    interactionPrompt?: string;
    onInteract?: InteractCallback;
};
export type NPCConfig = NPC[];

const presetConfigs = {
    "lobby": [
        {
            position: vectorAdd(LOBBY_POS, TUTORIAL_NPC_POS),
            direction: 3/2 * Math.PI,
            type: "trader_black",
            displayName: "Play the Tutorial!",
            interactionPrompt: "Learn how to play the game!",
            onInteract(playerId) { Lobby.getInstance()?.startTutorial(playerId); }
        },
        {
            position: vectorAdd(LOBBY_POS, SHOP_NPC_POS),
            direction: Math.PI,
            type: "piggy_banker",
            displayName: "Buy Towers!",
            interactionPrompt: "Open Shop",
            onInteract(playerId) { api.openShop(playerId, false, "tower-shop"); }
        },
    ]
} as const satisfies Record<string, NPCConfig>;
type PresetName = keyof typeof presetConfigs;

export class NPCManager {
    private readonly config: NPCConfig;
    private readonly maxSpawnsPerTick = 5;
    private readonly seeRadiusSq = 10**2;
    private npcData: Record<LifeformId, {
        cb?: InteractCallback;
        entityId: LifeformId;
        index: number;
        seenPlayersList: Set<PlayerId>;
        lastSeenPlayer: PlayerId | null;
    }> = {};
    private remainingIndicesToSpawn: Set<number>;
    private isDisposed: boolean = false;

    constructor(presetOrConfig: PresetName | NPCConfig) {
        if(typeof presetOrConfig === "string") {
            this.config = presetConfigs[presetOrConfig];
        } else {
            this.config = presetOrConfig;
        }

        this.remainingIndicesToSpawn = new Set(this.config.map((v,i) => i));
    }

    addNPCS(config: NPCConfig) {
        for(let npc of config) {
            this.config.push(npc);
            this.remainingIndicesToSpawn.add(this.config.length - 1);
        }
    }

    tick() {
        if(this.isDisposed) return;

        this.attemptSpawns();
        this.handleHeadTurning();
    }

    dispose() {
        for(const key in this.npcData) {
            const { entityId } = this.npcData[key];
            try { api.deleteMeshEntity(entityId); } catch { }
        }
        this.isDisposed = true;
    }

    private attemptSpawns() {
        // Try to spawn up to `maxSpawnsPerTick` NPCs, but only when the chunks are loaded
        let tickSpawns = 0;
        for(const i of this.remainingIndicesToSpawn) {
            if(tickSpawns >= this.maxSpawnsPerTick) break;
            const npc = this.config[i];
            if(api.getBlock(npc.position as Pos) === "Unloaded") continue;

            // Already remove from remaining indices to spawn; if spawning fails we don't try again
            this.remainingIndicesToSpawn.delete(i);
            tickSpawns++;

            const entityId = api.attemptCreateMeshEntity("Person", {
                pose: "standing",
                textures: { head: npc.type }
            }, npc.displayName);

            if(entityId === null) {
                errorLog(`Failed to spawn NPC ${npc.displayName}`);
                continue;
            }

            // Setup the entity
            api.setTargetedPlayerSettingForEveryone(entityId, "lockHeadToBody", true);
            api.setPosition(entityId, npc.position as Pos);
            api.setEntityRotation(entityId, 0, npc.direction, 0);

            api.setTargetedPlayerSettingForEveryone(entityId, "canAttack", false);
            api.setTargetedPlayerSettingForEveryone(entityId, "interactable", true);
            if(npc.interactionPrompt !== undefined) api.setTargetedPlayerSettingForEveryone(entityId, "interactionPrompt", npc.interactionPrompt);

            this.npcData[entityId] = {
                entityId,
                cb: npc.onInteract,
                index: i,
                seenPlayersList: new Set(),
                lastSeenPlayer: null
            };
        }
    }
    private handleHeadTurning() {
        // Make every NPC look at a player within its range, as well as wave if it's the first time seeing them
        npcLoop:
        for(const key in this.npcData) {
            const data = this.npcData[key];
            const config = this.config[data.index];
            const npcPos = config.position;

            let playerInRange = false;
            const tryPlayer = (playerId: PlayerId) => {
                try {
                    if(!api.isAlive(playerId)) throw "";
                } catch {
                    return true;
                }

                const playerPos = api.getPosition(playerId);

                const dist = squaredDistance(npcPos, playerPos);
                if(dist > this.seeRadiusSq) return true;

                playerInRange = true;

                const delta = vectorSubtract(npcPos, playerPos);
                const margin = Math.PI / 2;
                const angle = vectorToAngle([delta[0], delta[2]]);
                if(angle < config.direction - margin) return true;
                if(angle > config.direction + margin) return true;

                if(!data.seenPlayersList.has(playerId)) {
                    api.animateEntity(data.entityId, waveAnimation);
                    data.seenPlayersList.add(playerId);
                    data.lastSeenPlayer = playerId;
                }
                api.setEntityRotation(data.entityId, 0, angle, 0);
                return false;
            };

            const isDone = data.lastSeenPlayer === null ? false : !tryPlayer(data.lastSeenPlayer);
            if(isDone) return;

            for(const playerId of api.getPlayerIds()) {
                const shouldContinue = tryPlayer(playerId);
                if(shouldContinue) continue;
                else continue npcLoop;
            }

            // If there's no player near us, go back to default
            if(!playerInRange) {
                api.setEntityRotation(data.entityId, 0, config.direction, 0);
                data.lastSeenPlayer = null;
            }
        }
    }

    onClick(playerId: PlayerId, targetEId: LifeformId | null) {
        if(targetEId === null) return;
        if(!(targetEId in this.npcData)) return;

        this.npcData[targetEId].cb?.(playerId);
    }
}