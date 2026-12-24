tick;

// ===== PLAYER DATA =====
const playerJumpBlocks = {}

// ===== OWNER =====
const OWNER_NAME = "_Crafty"

// ===== PLAYER JOIN =====
function onPlayerJoin(playerId) {

    api.setClientOption(playerId, "lobbyLeaderboardInfo", {

        name: {
            displayName: "Name",
            sortPriority: 0,
        },

        jump: {
            displayName: "Jump Height",
            sortPriority: 1,
        },

        coins: {
            displayName: "Coins",
            sortPriority: 2,
        },

        world: {
            displayName: "World",
            sortPriority: 3,
        },
    })
}

// ===== HELPERS =====

function isOwner(playerId) {
    return api.getEntityName(playerId) === OWNER_NAME
}

function resolveTargets(senderId, selector) {

    const players = api.getPlayerIds()

    if (!selector) return []
    if (selector === "@a") return players
    if (selector === "@s") return [senderId]

    return players.filter(id =>
        api.getEntityName(id) === selector
    )
}

// ===== ARG PARSER (supports quotes) =====

function parseCommandArgs(input) {

    const args = []
    let current = ""
    let inQuotes = false

    for (let i = 0; i < input.length; i++) {

        const char = input[i]

        if (char === '"') {
            inQuotes = !inQuotes
            continue
        }

        if (char === " " && !inQuotes) {

            if (current !== "") {
                args.push(current)
                current = ""
            }

        } else {
            current += char
        }
    }

    if (current !== "") {
        args.push(current)
    }

    return args
}

// ===== COMMAND SYSTEM =====

function playerCommand(playerId, command) {

    if (!isOwner(playerId)) return false

    const raw = command.trim()
    const args = parseCommandArgs(raw.startsWith("/") ? raw.slice(1) : raw)

    const cmd = (args[0] || "").toLowerCase()

    // ===== GAMEMODE =====
    if (cmd === "gamemode") {

        const mode = args[1]
        if (!mode) return true

        api.setGamemode(playerId, mode)
        return true
    }

    // ===== GIVE =====
    if (cmd === "give") {

        const targetSel = args[1]
        const item = args[2]
        const amount = Number(args[3]) || 1

        if (!item) return true

        // ❌ block unquoted multi-word items
        if (item.includes(" ") && !raw.includes('"')) {
            return true
        }

        const targets = resolveTargets(playerId, targetSel)

        for (const t of targets) {
            api.giveItem(t, item, amount)
        }

        return true
    }

    // ===== TP =====
    if (cmd === "tp") {

        const targets = resolveTargets(playerId, args[1])
        const dests = resolveTargets(playerId, args[2])

        if (dests.length === 0) return true

        const pos = api.getPosition(dests[0])

        for (const t of targets) {
            api.setPosition(t, pos)
        }

        return true
    }

    return true
}

// ===== MAIN LOOP =====

function tick() {

    const players = api.getPlayerIds()

    // ===== UPDATE STATS =====
    for (const playerId of players) {

        const coins =
            api.getInventoryItemAmount(playerId, "Gold Coin")

        api.applyEffect(playerId, "test", null, {
            icon: "Gold Coin",
            displayName: String(coins),
        };

        api.applyEffect(playerId, "test", null, {
            icon: "Wand",
            displayName: "Made by: _Crafty",
        })

        const jumpAmount =
            Math.round(8 + (coins * 0.375))

        api.setClientOption(playerId, "jumpAmount", jumpAmount)

        playerJumpBlocks[playerId] =
            Math.round((jumpAmount / 5.333) * 10) / 10
    }

    // ===== LEADERBOARD =====
    for (const viewerId of players) {
        for (const targetId of players) {

            const coins =
                api.getInventoryItemAmount(targetId, "Gold Coin")

            let world = 1
            let color = "#22AA22"

            if (api.hasItem(targetId, "Cyan Wool")) {
                world = 5
                color = "#007777"
            } else if (api.hasItem(targetId, "Orange Wool")) {
                world = 4
                color = "#CC6000"
            } else if (api.hasItem(targetId, "Pink Wool")) {
                world = 3
                color = "#CC3691"
            } else if (api.hasItem(targetId, "Green Wool")) {
                world = 2
                color = "#008000"
            }

            api.setOtherEntitySetting(
                viewerId,
                targetId,
                "colorInLobbyLeaderboard",
                color
            )

            api.setOtherEntitySetting(
                viewerId,
                targetId,
                "lobbyLeaderboardValues",
                {
                    name: api.getEntityName(targetId),
                    jump: playerJumpBlocks[targetId],
                    coins: coins,
                    world: world,
                }
            )
        }
    }
}
