// player state tracking - using sets for quick lookups
const playerOnArmorBlock = new Set()
const playerOnSpeedBlock = new Set()
const playerSpeedTimer = new Map() // countdown timer in ticks for speed boost duration
const playerInSafeZone = new Set() // tracks if player is above y=12 (lobby area = peaceful mode)

handlePlayerJoin = (pId) => {
    // spawn in lobby mode - players start in peaceful area above y=12
    playerInSafeZone.add(pId)
    api.setClientOption(pId, "creative", false)
    api.setClientOption(pId, "canChange", false)
    
    // disable pvp in lobby but still allow mob attacks for testing
    for (const otherId of api.getPlayerIds()) {
        if (otherId !== pId) {
            api.setOtherEntitySetting(pId, otherId, "canAttack", false)
            api.setOtherEntitySetting(otherId, pId, "canAttack", false)
        }
    }
}

handleRespawn = (pId) => {
    // send player back to lobby mode when they die - same setup as join
    playerInSafeZone.add(pId)
    api.setClientOption(pId, "creative", false)
    api.setClientOption(pId, "canChange", false)
    
    // re-disable pvp for this player
    for (const otherId of api.getPlayerIds()) {
        if (otherId !== pId) {
            api.setOtherEntitySetting(pId, otherId, "canAttack", false)
            api.setOtherEntitySetting(otherId, pId, "canAttack", false)
        }
    }
}

// checks what blocks players are standing on and their y position - runs every 2 ticks for performance
// note; i could use onblockstand here, but after playing around with it, i figured it was too in-effective (keeps causing issues since it runs upto 80 ticks per second)
let blockCheckTick = 0

checkPlayerBlocks = () => {
    blockCheckTick++
    if (blockCheckTick < 2) return
    blockCheckTick = 0
    
    for (const pId of api.getPlayerIds()) {
        const blocks = api.getBlockTypesPlayerStandingOn(pId)
        const pos = api.getPosition(pId)
        const yPos = pos[1]
        
        // y-based zone system - above y=12 is lobby (peaceful), below is arena (combat)
        if (yPos > 12) {
            if (!playerInSafeZone.has(pId)) {
                playerInSafeZone.add(pId)
                
                // entering lobby - disable pvp but keep mob combat enabled
                api.setClientOption(pId, "creative", false)
                api.setClientOption(pId, "canChange", false)
                
                for (const otherId of api.getPlayerIds()) {
                    if (otherId !== pId) {
                        api.setOtherEntitySetting(pId, otherId, "canAttack", false)
                        api.setOtherEntitySetting(otherId, pId, "canAttack", false)
                    }
                }
            }
        } else {
            if (playerInSafeZone.has(pId)) {
                playerInSafeZone.delete(pId)
                
                // entering arena - enable full combat mode with health system
                api.setClientOption(pId, "creative", false)
                api.setClientOption(pId, "canChange", false)
                api.setClientOption(pId, "invincible", false)
                api.setClientOption(pId, "initialHealth", 100)
                api.setClientOption(pId, "maxHealth", 100)
                api.setHealth(pId, 100)
                
                // enable pvp for everyone
                for (const otherId of api.getPlayerIds()) {
                    if (otherId !== pId) {
                        api.setOtherEntitySetting(pId, otherId, "canAttack", true)
                        api.setOtherEntitySetting(otherId, pId, "canAttack", true)
                    }
                }
            }
        }
        
        // light gray concrete = armor dispenser block
        if (blocks.includes("Light Gray Concrete")) {
            if (!playerOnArmorBlock.has(pId)) {
                playerOnArmorBlock.add(pId)
                
                // give full diamond armor set directly to inventory
                api.giveItem(pId, "Diamond Helmet", 1)
                api.giveItem(pId, "Diamond Chestplate", 1)
                api.giveItem(pId, "Diamond Gauntlets", 1)
                api.giveItem(pId, "Diamond Leggings", 1)
                api.giveItem(pId, "Diamond Boots", 1)
                
                api.playSound(pId, "magicAccent3", 1, 1)
                api.sendMessage(pId, [
                    {str: "Diamond armour added to inventory!", style: {color: "#00FFFF", fontSize: "1.2rem", fontWeight: "bold"}}
                ])
            }
        } else {
            playerOnArmorBlock.delete(pId)
        }
        
        // red concrete = speed boost pad - gives 2x speed for 1 second after leaving just because we dont want the player to walk all the way to the arena (annoying sometimes)
        if (blocks.includes("Red Concrete")) {
            if (!playerOnSpeedBlock.has(pId)) {
                playerOnSpeedBlock.add(pId)
                api.setClientOption(pId, "speedMultiplier", 2)
            }
            playerSpeedTimer.set(pId, 20) // refresh timer while standing on it
        } else {
            if (playerOnSpeedBlock.has(pId)) {
                playerOnSpeedBlock.delete(pId)
                playerSpeedTimer.set(pId, 20) // start 1 second countdown
            }
            
            // countdown logic for speed boost after leaving red concrete
            if (playerSpeedTimer.has(pId)) {
                // sandstone or sand instantly cancels speed boost
                if (blocks.includes("Sandstone") || blocks.includes("Sand")) {
                    api.setClientOption(pId, "speedMultiplier", 1)
                    playerSpeedTimer.delete(pId)
                } else {
                    const remaining = playerSpeedTimer.get(pId) - 1
                    if (remaining <= 0) {
                        api.setClientOption(pId, "speedMultiplier", 1)
                        playerSpeedTimer.delete(pId)
                    } else {
                        playerSpeedTimer.set(pId, remaining)
                    }
                }
            }
        }
    }
}

// main tick loop - checks player positions
tickCodeBlock1 = () => {
    checkPlayerBlocks()
}
