export class ConnectionManager {
    constructor() {
        this.connections = [];
    }

    addConnection(room1, room2) {
        // Добавляем связь между комнатами (только ортогональные - без диагоналей)
        const dx = Math.abs(room1.x - room2.x);
        const dy = Math.abs(room1.y - room2.y);
        
        // Проверяем что связь ортогональная (горизонтальная или вертикальная)
        if (!((dx === 1 && dy === 0) || (dx === 0 && dy === 1))) {
            return false; // Отклоняем диагональные связи
        }

        const key = `${room1.x},${room1.y}-${room2.x},${room2.y}`;
        const reverseKey = `${room2.x},${room2.y}-${room1.x},${room1.y}`;
        
        if (!this.connections.includes(key) && !this.connections.includes(reverseKey)) {
            this.connections.push(key);
            return true;
        }
        return false;
    }

    hasConnection(room1, room2) {
        const key = `${room1.x},${room1.y}-${room2.x},${room2.y}`;
        const reverseKey = `${room2.x},${room2.y}-${room1.x},${room1.y}`;
        return this.connections.includes(key) || this.connections.includes(reverseKey);
    }

    getConnections() {
        return this.connections;
    }

    clear() {
        this.connections = [];
    }
}

export class MathUtils {
    static getAdjacentPositions(x, y, mapSize) {
        const positions = [];
        const directions = [
            { dx: 0, dy: -1 }, // вверх
            { dx: 0, dy: 1 },  // вниз
            { dx: -1, dy: 0 }, // влево
            { dx: 1, dy: 0 }   // вправо
        ];

        for (const dir of directions) {
            const newX = x + dir.dx;
            const newY = y + dir.dy;
            
            if (newX >= 0 && newX < mapSize && newY >= 0 && newY < mapSize) {
                positions.push({ x: newX, y: newY });
            }
        }

        return positions;
    }

    static getRandomDirection() {
        const directions = [
            { dx: 0, dy: -1 }, // вверх
            { dx: 0, dy: 1 },  // вниз
            { dx: -1, dy: 0 }, // влево
            { dx: 1, dy: 0 }   // вправо
        ];
        return directions[Math.floor(Math.random() * directions.length)];
    }

    static isValidPosition(x, y, mapSize) {
        return x >= 0 && x < mapSize && y >= 0 && y < mapSize;
    }
}
