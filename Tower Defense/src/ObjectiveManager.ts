import type { RecursiveReadonly, Pos, PlayerId } from "@bloxd";
import { colors } from "./constants";
import { debugLog, style } from "./utils";
import { middleTextUpper } from "./middleTextUpper";

type Objective = ({
    type: "arrows";
    position: Pos;
    text: string;
} | {
    type: "action",
    text: string;
}) & {
    onStart?: () => void;
    onCompleted?: () => void;
    isCompleted: () => boolean;
    autoContinue?: boolean;
};
export type ObjectiveData = Objective[];

export class ObjectiveManager {
    private readonly objectives: RecursiveReadonly<ObjectiveData>;
    private currObjectiveI: number;
    private paused = false;
    private get currentObjective() {
        return this.objectives[this.currObjectiveI];
    }
    private isDone = false;

    private playerId: PlayerId;

    private readonly intervalTicks: number;
    private tickCounter = 0;

    private get groundArrowId() {
        return `objective-ground-arrow-${this.playerId}`;
    }

    constructor(objectives: RecursiveReadonly<ObjectiveData>, forPlayer: PlayerId, startI: number = 0, intervalTicks: number = 2) {
        this.objectives = objectives;
        this.playerId = forPlayer;
        this.currObjectiveI = startI;
        this.intervalTicks = intervalTicks;

        this.startObjective();
    }

    tick() {
        if(this.isDone || this.paused) return;
        if(this.tickCounter++ % this.intervalTicks !== 0) return;
        if(!this.currentObjective.isCompleted()) return;

        // Finish current objective
        this.endObjective();

        // If there are no more objectives, stop
        this.currObjectiveI++;
        if(this.currObjectiveI >= this.objectives.length) {
            this.isDone = true;
            return;
        }

        // Continue with next objective
        if(this.currentObjective.autoContinue !== false) this.startObjective();
    }

    startObjective() {
        this.paused = false;

        if(this.currObjectiveI >= this.objectives.length) {
            this.isDone = true;
            return;
        }

        const objective = this.currentObjective;

        api.sendMessage(this.playerId, objective.text, { color: colors.yellow });
        if(objective.type === "arrows") {
            const position = objective.position.slice() as Pos;
            api.setClientOption(this.playerId, "groundArrowPath", {
                target: position
            });
            api.setDirectionArrow(this.playerId, this.groundArrowId, position, [style(objective.text, colors.yellow)], false, { fontSize: "2em" });
        } else if(objective.type === "action") {
            middleTextUpper.set(this.playerId, objective.text);
        }

        objective.onStart?.();
    }
    private endObjective() {
        this.cleanupObjective();

        this.currentObjective.onCompleted?.();
        this.paused = true;
    }
    private cleanupObjective() {
        const objective = this.currentObjective;

        if(objective.type === "arrows") {
            api.setClientOptionToDefault(this.playerId, "groundArrowPath");
            api.clearDirectionArrow(this.playerId, this.groundArrowId);
        } else if(objective.type === "action") {
            middleTextUpper.set(this.playerId, null);
        }
    }

    finish() {
        if(!this.paused) this.cleanupObjective();
        this.isDone = true;
    }
}