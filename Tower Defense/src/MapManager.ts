import { MapId } from "./constants";
import { TowerGame } from "./game";
import { Pine } from "./maps/Pine";
import { SubMap } from "./maps/Map";
import { TutorialMap } from "./maps/Tutorial";
import { Snow } from "./maps/Snow";
import { errorLog, parseMapVariation } from "./utils";
import { Desert } from "./maps/Desert";
import { Unlimited } from "./maps/Unlimited";

export const maps: Record<MapId, SubMap> = {
    [TutorialMap.id]: TutorialMap,
    [Pine.id]: Pine,
    [Snow.id]: Snow,
    [Desert.id]: Desert,
    [Unlimited.id]: Unlimited
};

export class MapManager {
    private readonly game: TowerGame;

    constructor(game: TowerGame) {
        this.game = game;
    }

    create(variation: string) {
        try {
            const { mapId, playerCount } = parseMapVariation(variation);

            return new maps[mapId](this.game, playerCount);
        } catch(e: any) {
            for(const player of this.game.playerIds) {
                api.matchmakeToVariation(player, "default");
            }
            throw e;
        }
    }
}