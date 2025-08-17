import { ROOM_TYPES, RoomSystem } from './roomSystem.js';
import { ConnectionManager, MathUtils } from './utils.js';

export class MapGenerator {
    constructor(mapSize = 5) {
        this.mapSize = mapSize;
        this.connectionManager = new ConnectionManager();
        this.map = [];
        this.playerStartPos = { x: Math.floor(mapSize / 2), y: mapSize - 1 };
        this.bossPos = null; // Будет определена случайно
    }

    generateMap() {
        this.initializeMap();
        this.fillAllRooms();
        this.generateMinimumSpanningTree();
        this.addExtraConnections();
        this.placeStartAndBoss();
        
        return {
            map: this.map,
            connections: this.connectionManager.getConnections(),
            playerStartPos: this.playerStartPos,
            bossPos: this.bossPos
        };
    }

    initializeMap() {
        this.connectionManager.clear();
        this.map = [];
        
        for (let y = 0; y < this.mapSize; y++) {
            this.map[y] = [];
            for (let x = 0; x < this.mapSize; x++) {
                this.map[y][x] = null;
            }
        }
    }

    fillAllRooms() {
        // Заполняем всю сетку 5x5 комнатами с ограничениями
        // ВАЖНО: Исключаем боссов - они размещаются только в placeStartAndBoss()
        const roomCounts = {
            'shop': 0,
            'chest': 0
        };
        const maxShops = 3;
        const maxChests = 3;
        
        for (let y = 0; y < this.mapSize; y++) {
            for (let x = 0; x < this.mapSize; x++) {
                let roomType = this.getRandomRoomTypeNoBoss(); // Используем метод БЕЗ боссов
                
                // Проверяем ограничения для магазинов и сундуков
                if (roomType === 'shop' && roomCounts.shop >= maxShops) {
                    // Если достигли лимита магазинов, выбираем другой тип
                    roomType = this.getAlternativeRoomType(['shop']);
                } else if (roomType === 'chest' && roomCounts.chest >= maxChests) {
                    // Если достигли лимита сундуков, выбираем другой тип
                    roomType = this.getAlternativeRoomType(['chest']);
                }
                
                // Увеличиваем счетчик для данного типа
                if (roomCounts.hasOwnProperty(roomType)) {
                    roomCounts[roomType]++;
                }
                
                this.map[y][x] = roomType;
            }
        }
    }

    getAlternativeRoomType(excludeTypes = []) {
        // Получаем случайный тип комнаты, исключая указанные типы
        // ВАЖНО: Босс генерируется только в placeStartAndBoss(), поэтому исключаем его отсюда
        const availableTypes = ['empty', 'battle', 'event'];
        const weights = [3, 5, 3]; // Соответствующие веса из ROOM_CONFIG
        
        // Убираем исключенные типы
        const filteredTypes = [];
        const filteredWeights = [];
        
        for (let i = 0; i < availableTypes.length; i++) {
            if (!excludeTypes.includes(availableTypes[i])) {
                filteredTypes.push(availableTypes[i]);
                filteredWeights.push(weights[i]);
            }
        }
        
        if (filteredTypes.length === 0) {
            return 'empty'; // Fallback
        }
        
        const totalWeight = filteredWeights.reduce((a, b) => a + b, 0);
        let random = Math.random() * totalWeight;
        
        for (let i = 0; i < filteredWeights.length; i++) {
            random -= filteredWeights[i];
            if (random <= 0) return filteredTypes[i];
        }
        
        return filteredTypes[0]; // Fallback
    }

    // Получить случайный тип комнаты БЕЗ босса (босс ставится отдельно)
    getRandomRoomTypeNoBoss() {
        const availableTypes = ['empty', 'battle', 'chest', 'shop', 'event'];
        const weights = [3, 5, 3, 2, 3]; // Соответствующие веса из ROOM_CONFIG
        
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        let random = Math.random() * totalWeight;
        
        for (let i = 0; i < weights.length; i++) {
            random -= weights[i];
            if (random <= 0) return availableTypes[i];
        }
        
        return 'empty'; // Fallback
    }

    generateMinimumSpanningTree() {
        // Создаем минимальное связующее дерево для обеспечения связности всех комнат
        const visited = new Set();
        const startPos = `${this.playerStartPos.x},${this.playerStartPos.y}`;
        visited.add(startPos);
        
        // Список всех возможных рёбер
        const edges = [];
        
        while (visited.size < this.mapSize * this.mapSize) {
            // Находим все возможные рёбра от посещённых к непосещённым узлам
            edges.length = 0;
            
            for (let y = 0; y < this.mapSize; y++) {
                for (let x = 0; x < this.mapSize; x++) {
                    const currentPos = `${x},${y}`;
                    if (visited.has(currentPos)) {
                        // Проверяем соседей
                        const neighbors = MathUtils.getAdjacentPositions(x, y, this.mapSize);
                        for (const neighbor of neighbors) {
                            const neighborPos = `${neighbor.x},${neighbor.y}`;
                            if (!visited.has(neighborPos)) {
                                edges.push({
                                    from: {x, y},
                                    to: neighbor,
                                    weight: Math.random() // Случайный вес для разнообразия
                                });
                            }
                        }
                    }
                }
            }
            
            if (edges.length === 0) break;
            
            // Выбираем случайное ребро (или с минимальным весом)
            edges.sort((a, b) => a.weight - b.weight);
            const selectedEdge = edges[0];
            
            // Добавляем соединение
            this.connectionManager.addConnection(selectedEdge.from, selectedEdge.to);
            visited.add(`${selectedEdge.to.x},${selectedEdge.to.y}`);
        }
    }

    addExtraConnections() {
        // Добавляем дополнительные соединения для создания циклов и альтернативных путей
        const extraConnections = Math.floor(this.mapSize * 0.8); // Примерно 4 дополнительных соединения для 5x5
        
        for (let i = 0; i < extraConnections; i++) {
            // Выбираем случайную комнату
            const x = Math.floor(Math.random() * this.mapSize);
            const y = Math.floor(Math.random() * this.mapSize);
            
            // Получаем соседей
            const neighbors = MathUtils.getAdjacentPositions(x, y, this.mapSize);
            
            if (neighbors.length > 0) {
                const randomNeighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
                // Пытаемся добавить соединение (если его еще нет)
                this.connectionManager.addConnection({x, y}, randomNeighbor);
            }
        }
    }

    placeStartAndBoss() {
        // Стартовая позиция (уже определена)
        this.map[this.playerStartPos.y][this.playerStartPos.x] = ROOM_TYPES.EMPTY;
        
        // Выбираем случайную комнату для босса (кроме стартовой)
        let validBossPositions = [];
        for (let y = 0; y < this.mapSize; y++) {
            for (let x = 0; x < this.mapSize; x++) {
                if (x !== this.playerStartPos.x || y !== this.playerStartPos.y) {
                    validBossPositions.push({x, y});
                }
            }
        }
        
        // Случайно выбираем позицию босса
        const randomIndex = Math.floor(Math.random() * validBossPositions.length);
        this.bossPos = validBossPositions[randomIndex];
        this.map[this.bossPos.y][this.bossPos.x] = ROOM_TYPES.BOSS;
    }

    getConnectionManager() {
        return this.connectionManager;
    }
}
