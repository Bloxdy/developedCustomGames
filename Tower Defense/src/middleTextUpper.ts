import type { PlayerId, CustomTextStyling, TextWithDisplayOptions } from "@bloxd";

type Text = string | CustomTextStyling | TextWithDisplayOptions;
type PlayerData = {
    queues: { text: Text; duration: number }[];
    lastQueuedTextStart: number;
    isOverridden: boolean;
};
/**
 * Small helper that allows queued texts with a duration as well as text overrides that stay until removed,
 * since `api.queueMiddleTextUpper` and `api.setClientOption(id, "middleTextUpper")` don't work well together
 */
class MiddleTextUpper {
    private players: Record<PlayerId, PlayerData> = {};

    private maybeInit(playerId: PlayerId) {
        this.players[playerId] ??= {
            queues: [],
            lastQueuedTextStart: -1,
            isOverridden: false
        };
    }

    queue(playerId: PlayerId, text: Text, duration: number) {
        this.maybeInit(playerId);
        this.players[playerId].queues.push({ text, duration });
    }

    set(playerId: PlayerId, text: Text | null) {
        this.maybeInit(playerId);
        if(!text) api.setClientOptionToDefault(playerId, "middleTextUpper");
        else api.setClientOption(playerId, "middleTextUpper", text);
        this.players[playerId].isOverridden = !!text;
    }

    tick() {
        for(const playerId in this.players) {
            const data = this.players[playerId];
            if(data.isOverridden) continue;
            if(data.queues.length <= 0) continue;

            if(data.lastQueuedTextStart >= 0) {
                if((api.now() - data.lastQueuedTextStart) < data.queues[0].duration) continue;
                data.queues.shift();
            }

            const text = data.queues[0]?.text;
            data.lastQueuedTextStart = text ? api.now() : -1;
            api.setClientOption(playerId, "middleTextUpper", text ?? "");
        }
    }
}
export const middleTextUpper = new MiddleTextUpper();