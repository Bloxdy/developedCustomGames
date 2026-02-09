// codeblock 4 - ALL floating items system (weapons, armor, fruits, equip everything)
// handles spawning and maintaining all the floating item waypoints

// tracking system for all the floating items in the arena
const floatingItems = new Map()

// weapon shop configuration - each waypoint gets one weapon type
const weaponTypes = ["Sword", "Bread", "Bow", "Crossbow", "Spear", "Dagger", "Club", "Mace"]
const material = "Diamond"

// spawn positions for weapon stations - arranged in kinda pillars around the lobby
const waypoints = [
    [69.5, 19.2, 12.5],
    [69.5, 19.2, 7.5],
    [74.5, 19.2, 7.5],
    [74.5, 19.2, 12.5],
    [61.5, 19.2, 12.5],
    [61.5, 19.2, 7.5],
    [56.5, 19.2, 7.5],
    [56.5, 19.2, 12.5]
]

// new fruit waypoints - one fruit per pillar
const fruitWaypoints = [
    {pos: [79.5, 19.5, 7.5], item: "Plum", name: "Plum"},
    {pos: [79.5, 19.5, 12.5], item: "Corn", name: "Corn"},
    {pos: [84.5, 19.5, 12.5], item: "Pear", name: "Pear"},
    {pos: [84.5, 19.5, 7.5], item: "Cherry", name: "Cherry"}
]

// all items waypoint - cycles through all items for display
const allItemsWaypoint = [65.5, 19.2, 9.5]
const allItemsList = [
    "Diamond Sword", "Diamond Bow", "Diamond Crossbow", "Diamond Spear",
    "Diamond Dagger", "Diamond Club", "Diamond Mace", "Bread",
    "Plum", "Corn", "Pear", "Cherry"
]
let currentAllItemsIndex = 0

const armorWaypoint = [65.5, 19.2, 2.5]

let currentIndex = 0

// spawns weapon stations one by one at each waypoint
const spawnNext = () => {
    if (currentIndex < waypoints.length) {
        const [x, y, z] = waypoints[currentIndex]
        const weaponType = weaponTypes[currentIndex]
        const weaponName = weaponType === "Bread" ? "Bread" : `${material} ${weaponType}`
        const displayName = weaponType
        
        // load chunk before spawning to prevent any bugs (just incase)
        api.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))
        setTickTimeout(() => {
            // spawn the floating item - players cant pick it up like norm
            const itemId = api.createItemDrop(x, y, z, weaponName, 1, false, {})
            if (itemId) {
                floatingItems.set(itemId, { x, y, z, weaponType, isArmor: false })
                // disable pickup for all players - they interact with it differently
                for (const pid of api.getPlayerIds()) {
                    api.setCantPickUpItem(pid, itemId)
                }
            }
            
            // spawn invisible mob as a label holder - scaled down so only nametag shows (creds to aura on youtube for this hack)
            const mobId = api.attemptSpawnMob("Wildcat", x, 15, z, {name: "s"})
            if (mobId) {
                api.scalePlayerMeshNodes(mobId, {"TorsoNode": [0, 4, 0]}) 
                api.setTargetedPlayerSettingForEveryone(mobId, "nameTagInfo", {backgroundColor: "rgba(0,0,0,0)", content: [{str: displayName, style: {fontSize: "60px", color: "#FFFFFF"}}]}, true)
                api.setMobSetting(mobId, "walkingSpeedMultiplier", 0) // frozen in place
                api.setMobSetting(mobId, "idleSound", null) // silent
            }
            
            // recursively spawn next station or move to fruits if done
            currentIndex++
            if (currentIndex < waypoints.length) {
                setTickTimeout(spawnNext, 1)
            } else {
                setTickTimeout(spawnFruits, 1)
            }
        }, 1)
    }
}

// spawns fruit waypoints - one fruit per pillar with nametag
let fruitIndex = 0
const spawnFruits = () => {
    if (fruitIndex < fruitWaypoints.length) {
        const {pos, item, name} = fruitWaypoints[fruitIndex]
        const [x, y, z] = pos
        
        api.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))
        setTickTimeout(() => {
            // spawn the fruit item
            const itemId = api.createItemDrop(x, y, z, item, 1, false, {})
            if (itemId) {
                floatingItems.set(itemId, { x, y, z, weaponType: item, isArmor: false })
                for (const pid of api.getPlayerIds()) {
                    api.setCantPickUpItem(pid, itemId)
                }
            }
            
            // spawn nametag mob - using same y as item spawn for proper alignment
            const mobId = api.attemptSpawnMob("Wildcat", x, y - 4.5, z, {name: "s"})
            if (mobId) {
                api.scalePlayerMeshNodes(mobId, {"TorsoNode": [0, 4, 0]}) 
                api.setTargetedPlayerSettingForEveryone(mobId, "nameTagInfo", {backgroundColor: "rgba(0,0,0,0)", content: [{str: name, style: {fontSize: "60px", color: "#FFFFFF"}}]}, true)
                api.setMobSetting(mobId, "walkingSpeedMultiplier", 0)
                api.setMobSetting(mobId, "idleSound", null)
            }
            
            fruitIndex++
            if (fruitIndex < fruitWaypoints.length) {
                setTickTimeout(spawnFruits, 1)
            } else {
                setTickTimeout(spawnAllItems, 1)
            }
        }, 1)
    }
}

// spawns the "Equip Everything" waypoint with cycling items
const spawnAllItems = () => {
    const [x, y, z] = allItemsWaypoint
    
    api.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))
    setTickTimeout(() => {
        // spawn the first item
        const itemName = allItemsList[currentAllItemsIndex]
        const itemId = api.createItemDrop(x, y, z, itemName, 1, false, {})
        if (itemId) {
            floatingItems.set(itemId, { x, y, z, weaponType: "AllItems", isArmor: false, isAllItems: true })
            for (const pid of api.getPlayerIds()) {
                api.setCantPickUpItem(pid, itemId)
            }
        }
        
        // spawn nametag mob at y=15 like the weapons
        const mobId = api.attemptSpawnMob("Wildcat", x, 15, z, {name: "s"})
        if (mobId) {
            api.scalePlayerMeshNodes(mobId, {"TorsoNode": [0, 4, 0]}) 
            api.setTargetedPlayerSettingForEveryone(mobId, "nameTagInfo", {backgroundColor: "rgba(0,0,0,0)", content: [{str: "Equip Everything", style: {fontSize: "60px", color: "#FFFFFF"}}]}, true)
            api.setMobSetting(mobId, "walkingSpeedMultiplier", 0)
            api.setMobSetting(mobId, "idleSound", null)
        }
        
        setTickTimeout(spawnArmor, 1)
    }, 1)
}

// spawns the armor thingy
const spawnArmor = () => {
    const [x, y, z] = armorWaypoint
    const armorName = `${material} Chestplate`
    
    api.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))
    setTickTimeout(() => {
        const itemId = api.createItemDrop(x, y, z, armorName, 1, false, {})
        if (itemId) {
            floatingItems.set(itemId, { x, y, z, weaponType: "Chestplate", isArmor: true })
            for (const pid of api.getPlayerIds()) {
                api.setCantPickUpItem(pid, itemId)
            }
        }
        
        // spawn label mob slightly offset from the item
        const mobId = api.attemptSpawnMob("Wildcat", x, 15, z + 1, {name: "s"})
        if (mobId) {
            api.scalePlayerMeshNodes(mobId, {"TorsoNode": [0, 4.5, 0]})
            api.setTargetedPlayerSettingForEveryone(mobId, "nameTagInfo", {backgroundColor: "rgba(0,0,0,0)", content: [{str: "Armour", style: {fontSize: "60px", color: "#FFFFFF"}}]}, true)
            api.setMobSetting(mobId, "walkingSpeedMultiplier", 0)
            api.setMobSetting(mobId, "idleSound", null)
        }
    }, 1)
}

// kick off the spawn sequence
spawnNext()

// cycle through all items at the "Equip Everything" waypoint every 2 seconds
setTickInterval(() => {
    currentAllItemsIndex = (currentAllItemsIndex + 1) % allItemsList.length
    
    // find and replace the all items station with next item
    for (const [itemId, data] of floatingItems) {
        if (data.isAllItems && api.checkValid(itemId)) {
            // delete old item first
            api.deleteItemDrop(itemId)
            floatingItems.delete(itemId)
            
            // wait a tick before spawning new one to ensure old one is gone
            setTickTimeout(() => {
                const itemName = allItemsList[currentAllItemsIndex]
                const newItemId = api.createItemDrop(data.x, data.y, data.z, itemName, 1, false, {})
                if (newItemId) {
                    floatingItems.set(newItemId, data)
                    for (const pid of api.getPlayerIds()) {
                        api.setCantPickUpItem(pid, newItemId)
                    }
                }
            }, 1)
            break
        }
    }
}, 40)

// respawn ALL floating items every 3 seconds to prevent despawning glitches
// EXCEPT the "Equip Everything" item which is handled by the cycling interval
setTickInterval(() => {
    const itemsArray = Array.from(floatingItems.entries())
    
    // stagger the respawns slightly to avoid lag spike
    itemsArray.forEach(([itemId, data], index) => {
        // skip "Equip Everything" - it's handled by the cycling interval
        if (data.isAllItems) {
            return
        }
        
        setTickTimeout(() => {
            // delete old item if it exists
            if (api.checkValid(itemId)) {
                api.deleteItemDrop(itemId)
            }
            
            // respawn the item
            let itemName
            if (data.weaponType === "Bread") {
                itemName = "Bread"
            } else if (["Plum", "Corn", "Pear", "Cherry"].includes(data.weaponType)) {
                itemName = data.weaponType
            } else {
                itemName = `${material} ${data.weaponType}`
            }
            const newItemId = api.createItemDrop(data.x, data.y, data.z, itemName, 1, false, {})
            if (newItemId) {
                floatingItems.delete(itemId)
                floatingItems.set(newItemId, data)
                for (const pid of api.getPlayerIds()) {
                    api.setCantPickUpItem(pid, newItemId)
                }
            }
        }, index * 2)
    })
}, 60) // 60 ticks = 3 seconds

// handle new players joining - prevent them from picking up display items
handlePlayerJoinItems = (pId) => {
    for (const itemId of floatingItems.keys()) {
        if (api.checkValid(itemId)) {
            api.setCantPickUpItem(pId, itemId)
        }
    }
}

// main tick loop - keeps items floating
tickCodeBlock4 = () => {
    // force all floating items to stay at their spawn height with upward velocity
    for (const [itemId, data] of floatingItems) {
        if (api.checkValid(itemId)) {
            const pos = api.getPosition(itemId)
            if (pos[1] < data.y) {
                api.setPosition(itemId, data.x, data.y, data.z)
            }
            api.setVelocity(itemId, 0, 1, 0)
        }
    }
}
