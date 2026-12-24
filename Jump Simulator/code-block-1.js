// REWARDS CODE
api.setPosition(myId, 11.50, 1.00, 17.00);
api.giveItem(myId, "Gold Coin", [AMOUNT]);
const speed = 200;
api.sendFlyingMiddleMessage(myId, ["+[AMOUNT] Gold Coins"], speed);
api.sendMessage(playerId, [{ icon: "fa-solid fa-coins", style: { color: "gold" } }, " +[AMOUNT] Gold Coins"]);
