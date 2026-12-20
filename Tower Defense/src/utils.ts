import type { TranslatedText, EntityId, NodeName, StyledText, StyledIcon, Pos, CustomTextStyling, PlayerId } from "@bloxd";
import { sayDialogue, clearDialogue } from "@plugins/dialogue";
import { colors, MapId, mapIds, MODE } from "./constants";
import { TowerConfig } from "./towers/Tower";
import { middleTextUpper } from "./middleTextUpper";
import { modifierDisplayNames } from "./enemies/Enemy";

type Vec2 = Readonly<[number, number]>;

export const vectorAdd = function(v1: Readonly<Pos>, v2: Readonly<Pos>): Pos {
    return [
        v1[0] + v2[0],
        v1[1] + v2[1],
        v1[2] + v2[2]
    ];
};
export const vectorSubtract = function(v1: Readonly<Pos>, v2: Readonly<Pos>): Pos {
    return [
        v1[0] - v2[0],
        v1[1] - v2[1],
        v1[2] - v2[2]
    ];
};
export const normalizeVector = function(vec: Readonly<Pos>): Pos {
    const [ x, y, z ] = vec;
    const lenSq = x*x + y*y + z*z
    if (lenSq > 0) {
        const factor = 1 / Math.sqrt(lenSq);
        return [ vec[0] * factor, vec[1] * factor, vec[2] * factor];
    }

    return [0, 0, 0];
};
export const normalizeVector2D = function(vec: Vec2) {
    const [ x, y ] = vec;
    const lenSq = x*x + y*y;
    if (lenSq > 0) {
        const factor = 1 / Math.sqrt(lenSq);
        return [ vec[0] * factor, vec[1] * factor ];
    }

    return [0, 0 ];
};
/** 2D Vector -> Entity look direction */
export const vectorToAngle = function(vec: Vec2) {
    return Math.atan2(vec[0], vec[1]) + Math.PI;
};
export const squaredDistance = function(v1: Readonly<Pos>, v2: Readonly<Pos>): number {
    const x = v1[0] - v2[0];
    const y = v1[1] - v2[1];
    const z = v1[2] - v2[2];

    return x*x + y*y + z*z;
};

// GPT-Generated
export const closestVectorToPolyline = function (A: Vec2, points: Vec2[]): Vec2 {
    if (points.length === 0) {
        throw new Error("Polyline must contain at least one point");
    }

    let bestVector: Vec2 = [
        points[0][0] - A[0],
        points[0][1] - A[1]
    ];

    let bestDistSq = bestVector[0] ** 2 + bestVector[1] ** 2;

    for (let i = 0; i < points.length - 1; i++) {
        const P = points[i];
        const Q = points[i + 1];

        const dx = Q[0] - P[0];
        const dy = Q[1] - P[1];

        const lenSq = dx * dx + dy * dy;

        let t = lenSq === 0 ? 0 :
            ((A[0] - P[0]) * dx + (A[1] - P[1]) * dy) / lenSq;

        t = Math.max(0, Math.min(1, t));

        const closest: Vec2 = [
            P[0] + t * dx,
            P[1] + t * dy
        ];

        const v: Vec2 = [
            closest[0] - A[0],
            closest[1] - A[1]
        ];

        const distSq = v[0] ** 2 + v[1] ** 2;

        if (distSq < bestDistSq) {
            bestDistSq = distSq;
            bestVector = v;
        }
    }

    return bestVector;
};

export const clamp = function(val: number, min: number, max: number) {
    if(val < min) return min;
    if(val > max) return max;
    return val;
}

export const getRectLowHigh = function(rect: Readonly<[Pos, Pos]>): { low: Pos; high: Pos } {
	const [ pos1, pos2 ] = rect;

	return {
		low: [
            Math.min(pos1[0], pos2[0]),
            Math.min(pos1[1], pos2[1]),
            Math.min(pos1[2], pos2[2])
        ],
		high: [
            Math.max(pos1[0], pos2[0]),
            Math.max(pos1[1], pos2[1]),
            Math.max(pos1[2], pos2[2])
        ]
	};
};
export const getCenterofLowHigh = function(low: Readonly<Pos>, high: Readonly<Pos>) {
    return [
        low[0] + (high[0] - low[0] + 1)/2,
        low[1] + (high[1] - low[1] + 1)/2,
        low[2] + (high[2] - low[2] + 1)/2
    ];
}


export const debugLog = function(message: string) {
    if(MODE === "DEV") {
        api.broadcastMessage([
            { str: "[Debug]: ", style: { color: colors.green } },
            { str: message }
        ]);
    }
};
export const errorLog = function(error: string | Error) {
    if(MODE === "DEV") {
        api.broadcastMessage([
            { str: "[ERROR]: ", style: { color: colors.red } },
            { str: typeof error === "string" ? error : error.message }
        ]);
    }
};
export const style = function(text: string, color: string): StyledText {
    return { str: text, style: { color: color } };
};
export const broadcast = function(message: string | CustomTextStyling, playerIds: PlayerId[]) {
    api.broadcastMessage(message);
    for(const id of playerIds) middleTextUpper.queue(id, message, 3000);
};

export const formatTime = function(timeMs: number) {
    timeMs = (Number.isNaN(timeMs) || !Number.isFinite(timeMs)) ? 0 : Math.max(0, timeMs);
    const timeSeconds = Math.ceil(timeMs / 1000);
    const secsLeft = timeSeconds % 60;
    const minsLeft = Math.floor(timeSeconds / 60);

    const timeStr = minsLeft ? `${minsLeft}:${secsLeft.toString().padStart(2, "0")}` : `${secsLeft}s`;

    return timeStr;
};

export type ParticleGunshotOptions = {
    fromPos: Pos;
    toPos: Pos;
    direction?: Pos;
    velocity?: number;
    color?: [number, number, number, number];
    size?: number;
    spray?: Pos;
    texture?: string;
};
export const doParticleGunshot = function(opts: ParticleGunshotOptions) {
    const {
        fromPos,
        toPos,
        direction = normalizeVector(vectorSubtract(toPos, fromPos)),
        velocity = 50,
        color = [255, 255, 120, 1],
        size = 0.2,
        spray = [0, 0, 0],
        texture = "square_particle"
    } = opts;

    const dist = Math.sqrt(squaredDistance(fromPos, toPos));

    api.playParticleEffect({
        pos1: fromPos,
        pos2: fromPos,
        dir1: vectorSubtract(direction, spray),
        dir2: vectorAdd(direction, spray),
        minSize: size,
        maxSize: size,
        minLifeTime: dist / velocity,
        maxLifeTime: dist / velocity,
        velocityGradients: [
            {
                timeFraction: 0,
                factor: velocity,
                factor2: velocity,
            },
        ],
        colorGradients: [
            {
                timeFraction: 0,
                minColor: color,
                maxColor: color,
            },
        ],
        texture: texture,
        blendMode: 1,
        hideDist: 100,
        manualEmitCount: 1,
        minEmitPower: 1,
        maxEmitPower: 1,
        gravity: [0, 0, 0]
    });
};

export const COINS: StyledIcon = { icon: "coins", style: { color: colors.yellow } };
export const DIAMOND: StyledIcon = { icon: "Diamond" };

export type CustomPose = Record<NodeName, {
    rotation?: Readonly<Pos>;
    position?: Readonly<Pos>;
}>;
export const setEntityPose = function(entityId: EntityId, pose: CustomPose | null) {
    if(pose === null) {
        api.animateEntity(entityId, null);
        return;
    }

    const bones: any = {};

    for(const nodeName in pose) {
        const nodePose = pose[nodeName];
        const bone: any = {};

        if(nodePose.position) {
            bone.position = {
                "0.0": {
                    post: nodePose.position
                }
            };
        }
        if(nodePose.rotation) {
            bone.rotation = {
                "0.0": {
                    post: nodePose.rotation
                }
            };
        }

        bones[nodeName] = bone;
    }

    api.animateEntity(entityId, {
        animation_length: 1,
        loop: "hold_on_last_frame",
        bones: bones
    });
};

// Required XP = (level - 1) * 5 + 50
// Level = (xp - 50) / 5 + 1
// Exception: For level 0 required xp = 0
export const getXPForLevel = function(level: number) {
    return level === 0 ? 0 : (level - 1) * 5 + 50;
};

export const getTowerStatsText = function(config: TowerConfig): CustomTextStyling {
    return [
        ` - Damage per hit: `, style(`${config.stats.damage}`, colors.green),
        `\n - Hit Cooldown: `, style(`${(config.stats.interval/1000).toFixed(2)}s`, colors.green),
        `\n - Reach Distance: `, style(`${config.stats.reach}`, colors.green),
        config.placementLimit !== undefined
            ? [`\n - Placement Limit: `, style(`${config.placementLimit ?? 5}`, colors.green)]
            : "",
        config.detectedModifiers.length !== 0
            ? [ "\n - Detects: ", style(config.detectedModifiers.map(m => modifierDisplayNames[m]).join(", "), colors.green) ]
            : "",
        config.targetSelection === "all-in-reach"
            ? style("\nDamages every enemy in reach with every hit!", colors.yellow)
            : ""
    ].flat();
};

const isDefaultVariation = (variation: string): boolean => {
    if(variation === "default") return true;

    const split = variation.split("-");
    if(split.length !== 2) return true;
    if(!/^\d+$/.test(split[1])) return true;
    if(!mapIds.includes(split[0] as MapId)) return true;

    return false;
};
export const getLobbyVariation = function() {
    const rawVariation = api.getVariation();
    return isDefaultVariation(rawVariation) ? rawVariation : "default";
};
export const parseMapVariation = function(variation: string) {
    if(isDefaultVariation(variation)) throw new Error("Variation passed into parseMapVariation wasn't a valid map variation.");

    const split = variation.split("-");
    return {
        mapId: split[0] as MapId,
        playerCount: Number(split[1])
    };
};
export const writeMapVariation = function(mapId: MapId, playerCount: number = 1) {
    return `${mapId}-${playerCount}`;
};

export const sayCaptainDialogue = function(playerIds: PlayerId[], text: string | TranslatedText, durationMs: number) {
    for(const playerId of playerIds) {
        try {
            sayDialogue(playerId, text, {
                speakerName: [{ icon: "Trader Black", }, "Captain"],
                voice: "regular",
                durationMs
            });
        } catch {
            errorLog("Error saying dialogue for player " + playerId);
        }
    }
};

export const makeComputedArray = function<T = any>(computeValueFn: (index: number) => T): T[] {
    // Don't try this at home kids
    return new Proxy([], {
        get(_target, prop) {
            if(prop === "length") return Infinity;

            if (typeof prop === "string" && /^\d+$/.test(prop)) {
                const index = Number(prop);
                return computeValueFn(index);
            }
      
            return ([] as any)[prop];
        }
    });
};

const rightInfoTextFooter = [
    { str: "\n--------\nCheck out ", style: { fontSize: ".9rem" } },
    // +'s to bypass bloxd's chat filter
    { str: "h+t+t+p+s+:+/+/+b+l+o+x+d+h+u+b+.+c+o+m+/".replaceAll("+",""), style: { color: "#61f3ff", fontWeight: "Bold", fontSize: ".9rem" } },
    { str: "\nAn unofficial social hub for bloxd", style: { fontSize: ".8rem" } }
];
export const setRightInfoText = function(playerId: PlayerId, text: string | CustomTextStyling) {
    const value = typeof text === "string"
        ? [ text, ...rightInfoTextFooter ]
        : [ ...text, ...rightInfoTextFooter ];
    api.setClientOption(playerId, "RightInfoText", value);
};

export const randomPick = function<T = any>(array: T[]): T {
    return array[Math.floor(Math.random() * array.length)];
};

export const playGameSound = function(sound: string, position: Pos | null, rate?: number) {
    api.broadcastSound(sound, 1, rate ?? 1, position ? {
        playerIdOrPos: position
    } : undefined);
}