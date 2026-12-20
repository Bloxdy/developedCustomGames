# Tower Defense Game
![tower game](./assets/Thumbnail.png)
## About this project
This project has the code for a tower-defense style game in bloxd.   
You can use it to learn from, as a basis for your own version of such a game, or to feed into your favourite AI if you don't want to use your brain.   
This README will go into how to create your own tower defense game, as well as explain how the code works on a high level, and the source code itself has elaborate comments to make it easier to understand for beginners.

## Get your own game running
To run this game, first paste all the schematics from the [assets](./assets/) folder at the specified positions.   
Then, load the code from [src](./src/) into worldcode by linking the folder, and the game should run.   
If you want to publish the game, you will need to use //exportworld, as the maps are too big for a regular schematic.

## How this codebase works
Every lobby has a main game class, which is either an instance of [TowerGame](./src/game.ts) or of [Lobby](./src/lobby.ts), depending on the variation. To use callbacks, you need to write `[mainGameClass].events.on("bloxd|callbackNameYouWant", () => [callback code here...])`. This same code also works for custom events like `enemy-killed` (in that case without the `bloxd|`-prefix). This way you can have multiple callbacks for the same event, but there are some caveats, which you can read about [here](./src/index.ts#L34-38).   
Other stuff that may be interesting is the [player data manager](./src/PlayerData.ts), the [EventEmitter](./src/EventEmitter.ts) implementation, or the [NPCManager](./src/NPCManager.ts) and [ObjectiveManager](./src/ObjectiveManager.ts). And there's also [utils](./src/utils.ts) ig

## Enemies
Enemies are mobs that walk along the map's path until they reach the end (the "base") or get killed by towers.
This is done by making the mob walk towards the next of a defined list of positions, and using the next position as the mob gets close enough to the current one.   
Different enemies can have all sorts of variables, like `mobType`, `speed`, `modifier` and much more. See a full list with explainations [here](./src/enemies/Enemy.ts#L58-76).

To create your own basic enemy, you can copy an existing enemy's code, say the [Zombie's](./src/enemies/Zombie.ts), into a new file (within the [enemies](./src/enemies/) directory!). Then update the class name and `static readonly type` to whatever you'd like, but make sure to add the `type` to the list of `enemyTypes` in [constants.ts](./src/constants.ts#L37-47). Finally, add your class to the list of `enemies` in the [enemy manager](./src/EnemyManager.ts), and you've added your own custom enemy, how awesome!!   
You can then modify more things like `speed`, `mobType` or `mobVariation` to make it unique. You can even override some methods from the base `Enemy` class for more customization options (see [Corrupted Zombie](./src/enemies/ZombieCorrupted.ts) for an example).   
How to add your enemy to a map's waves will be explained in the Maps chapter.

## Towers
Towers are the things you place which then do damage to enemies. Towers also often have visual effects like gunshots or swing animations built in.

To create your own tower, copy an existing tower's code, like the [Hunter's](./src/towers/Archer.ts), into a new file (wirthin the [towers](./src/towers/) directory!). Then update the class name, as well as the property `type` in `static readonly config` to whatever you'd like, but make sure to add the `type` to the list of `towerTypes` in [constants.ts](./src/constants.ts#L51-59). Finally, add your class to the list of `towers` in the [tower manager](./src/TowerManager.ts), and you're done!   
You can then modify things inside of the `config` to customize your tower. For examples of a more complex tower including custom poses, see [Sniper](./src/towers/Sniper.ts).

## Maps
Maps hold information on what enemies each wave has and when they are spawned, as well as define their path, and a bunch more stuff that you can have a look at [here](./src/maps/Map.ts). Joining into a map works by matchmaking to the according variation

To create your own map, just like before, copy an existing map, change the class name and `static readonly id`, the latter of which you need to add to `mapIds` in [constants.ts](./src/constants.ts). Make sure that the id follows the guidelines specified there, otherwise it may cause bugs with invalid variations. Then you can change stuff again.   
If you want to create your own unlimited map, you can have a look at the code for it [here](./src/maps/Unlimited.ts), but do so at your own risk.