// Типы комнат
export const ROOM_TYPES = {
    EMPTY: 'empty',
    BATTLE: 'battle',
    CHEST: 'chest',
    SHOP: 'shop',
    EVENT: 'event',
    BOSS: 'boss'
};

// Конфиг комнат
export const ROOM_CONFIG = {
    [ROOM_TYPES.EMPTY]: { color: 0x444444, symbol: '·', weight: 3 },
    [ROOM_TYPES.BATTLE]: { color: 0xff4444, symbol: '⚔', weight: 5 },
    [ROOM_TYPES.CHEST]: { color: 0xffaa00, symbol: '📦', weight: 3 },
    [ROOM_TYPES.SHOP]: { color: 0x44ff44, symbol: '🏪', weight: 2 },
    [ROOM_TYPES.EVENT]: { color: 0xff44ff, symbol: '?', weight: 3 },
    [ROOM_TYPES.BOSS]: { color: 0xff0000, symbol: '👑', weight: 0 }
};

export class RoomSystem {
    static getRandomRoomType() {
        const weights = [];
        const types = [];
        
        for (let type in ROOM_CONFIG) {
            if (ROOM_CONFIG[type].weight > 0) {
                weights.push(ROOM_CONFIG[type].weight);
                types.push(type);
            }
        }
        
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        let random = Math.random() * totalWeight;
        
        for (let i = 0; i < weights.length; i++) {
            random -= weights[i];
            if (random <= 0) return types[i];
        }
        
        return ROOM_TYPES.EMPTY;
    }

    static getRoomMessage(roomType) {
        switch(roomType) {
            case ROOM_TYPES.BATTLE:
                return '⚔ Битва! Приготовься к дуэли змей!';
            case ROOM_TYPES.CHEST:
                return '📦 Сундук с выпечкой! Что же внутри?';
            case ROOM_TYPES.SHOP:
                return '🏪 Пекарня-магазин. Время закупиться!';
            case ROOM_TYPES.EVENT:
                return '? Загадочное событие...';
            case ROOM_TYPES.BOSS:
                return '👑 Змей-Император ждёт тебя!';
            default:
                return '· Пустая комната. Можно передохнуть.';
        }
    }
}
