// Генератор арен для змейка-геймплея
export class ArenaGenerator {
    constructor() {
        this.CELL_TYPES = {
            EMPTY: 0,
            WALL: 1,
            PLAYER_SPAWN: 2,
            ENEMY_SPAWN: 3,
            FOOD: 4
        };
    }

    // Основная функция генерации арены по уровню сложности
    generateArena(level = 1) {
        let arenaData;
        
        switch(level) {
            case 1:
                arenaData = this.generateLevel1(); // Пустая арена 25x25
                break;
            case 2:
                arenaData = this.generateLevel2(); // Простые препятствия 22x22
                break;
            case 3:
                arenaData = this.generateLevel3(); // Структуры 20x20
                break;
            case 4:
                arenaData = this.generateLevel4(); // Симметричные паттерны 18x18
                break;
            case 5:
                arenaData = this.generateLevel5(); // Лабиринты 16x16
                break;
            default:
                arenaData = this.generateLevel1();
        }

        // Проверка специальных типов арен (5% шанс каждого)
        const specialType = Math.random();
        if (specialType < 0.05) {
            arenaData = this.generateSpiralArena(arenaData.size);
        } else if (specialType < 0.10) {
            arenaData = this.generateArenaType(arenaData.size);
        } else if (specialType < 0.15) {
            arenaData = this.generateIslandsArena(arenaData.size);
        }
        this.validateArena(arenaData);
        return arenaData;
    }

    // Уровень 1 - Пустая арена 25x25
    generateLevel1() {
        const size = 25;
        const arena = this.createEmptyArena(size);
        
        // 0-1 препятствий
        const obstacleCount = Math.random() < 0.5 ? 1 : 0;
        for (let i = 0; i < obstacleCount; i++) {
            this.placeRandomObstacle(arena, size);
        }

        this.setSpawnPoints(arena, size);
        return { arena, size };
    }

    // Уровень 2 - Простые препятствия 22x22
    generateLevel2() {
        const size = 22;
        const arena = this.createEmptyArena(size);
        
        // 2-4 одиночных блока-стены
        const obstacleCount = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < obstacleCount; i++) {
            this.placeSingleWall(arena, size);
        }

        this.setSpawnPoints(arena, size);
        return { arena, size };
    }

    // Уровень 3 - Структуры 20x20
    generateLevel3() {
        const size = 20;
        const arena = this.createEmptyArena(size);
        
        // Генерируем фигуры: L-образные стены, квадраты 2x2 с дыркой, линии
        const structureCount = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < structureCount; i++) {
            const structureType = Math.floor(Math.random() * 3);
            switch(structureType) {
                case 0:
                    this.placeLShape(arena, size);
                    break;
                case 1:
                    this.placeHollowSquare(arena, size);
                    break;
                case 2:
                    this.placeLine(arena, size);
                    break;
            }
        }

        this.setSpawnPoints(arena, size);
        return { arena, size };
    }

    // Уровень 4 - Симметричные паттерны 18x18
    generateLevel4() {
        const size = 18;
        const arena = this.createEmptyArena(size);
        
        // Генерируем паттерн в центре и зеркалим
        const patternType = Math.floor(Math.random() * 3);
        switch(patternType) {
            case 0:
                this.createCrossPattern(arena, size);
                break;
            case 1:
                this.createFramePattern(arena, size);
                break;
            case 2:
                this.createCornerPattern(arena, size);
                break;
        }

        this.setSpawnPoints(arena, size);
        return { arena, size };
    }

    // Уровень 5 - Лабиринты 16x16
    generateLevel5() {
        const size = 16;
        const arena = this.createEmptyArena(size);
        
        // Рекурсивное деление для создания лабиринта
        this.recursiveDivision(arena, 1, 1, size - 2, size - 2);
        
        this.setSpawnPoints(arena, size);
        return { arena, size };
    }

    // Создание пустой арены
    createEmptyArena(size) {
        const arena = [];
        for (let y = 0; y < size; y++) {
            arena[y] = [];
            for (let x = 0; x < size; x++) {
                // Стены по периметру
                if (x === 0 || x === size - 1 || y === 0 || y === size - 1) {
                    arena[y][x] = this.CELL_TYPES.WALL;
                } else {
                    arena[y][x] = this.CELL_TYPES.EMPTY;
                }
            }
        }
        return arena;
    }

    // Размещение случайного препятствия
    placeRandomObstacle(arena, size) {
        let attempts = 100;
        while (attempts > 0) {
            const x = 3 + Math.floor(Math.random() * (size - 6));
            const y = 3 + Math.floor(Math.random() * (size - 6));
            
            if (arena[y][x] === this.CELL_TYPES.EMPTY) {
                arena[y][x] = this.CELL_TYPES.WALL;
                break;
            }
            attempts--;
        }
    }

    // Размещение одиночной стены (не ближе 3 клеток к краям)
    placeSingleWall(arena, size) {
        let attempts = 100;
        while (attempts > 0) {
            const x = 3 + Math.floor(Math.random() * (size - 6));
            const y = 3 + Math.floor(Math.random() * (size - 6));
            
            if (arena[y][x] === this.CELL_TYPES.EMPTY) {
                arena[y][x] = this.CELL_TYPES.WALL;
                break;
            }
            attempts--;
        }
    }

    // L-образная фигура
    placeLShape(arena, size) {
        let attempts = 50;
        while (attempts > 0) {
            const x = 2 + Math.floor(Math.random() * (size - 6));
            const y = 2 + Math.floor(Math.random() * (size - 6));
            
            const rotation = Math.floor(Math.random() * 4);
            if (this.canPlaceLShape(arena, x, y, rotation, size)) {
                this.placeLShapeAt(arena, x, y, rotation);
                break;
            }
            attempts--;
        }
    }

    canPlaceLShape(arena, x, y, rotation, size) {
        const positions = this.getLShapePositions(x, y, rotation);
        for (const pos of positions) {
            if (pos.x < 0 || pos.x >= size || pos.y < 0 || pos.y >= size ||
                arena[pos.y][pos.x] !== this.CELL_TYPES.EMPTY) {
                return false;
            }
        }
        return true;
    }

    getLShapePositions(x, y, rotation) {
        const base = [
            {x: 0, y: 0}, {x: 1, y: 0}, {x: 2, y: 0}, {x: 0, y: 1}
        ];
        
        return base.map(pos => {
            let newX = pos.x, newY = pos.y;
            
            // Поворот
            for (let i = 0; i < rotation; i++) {
                const temp = newX;
                newX = -newY;
                newY = temp;
            }
            
            return {x: x + newX, y: y + newY};
        });
    }

    placeLShapeAt(arena, x, y, rotation) {
        const positions = this.getLShapePositions(x, y, rotation);
        for (const pos of positions) {
            arena[pos.y][pos.x] = this.CELL_TYPES.WALL;
        }
    }

    // Квадрат 2x2 с дыркой
    placeHollowSquare(arena, size) {
        let attempts = 50;
        while (attempts > 0) {
            const x = 2 + Math.floor(Math.random() * (size - 5));
            const y = 2 + Math.floor(Math.random() * (size - 5));
            
            if (this.canPlaceHollowSquare(arena, x, y)) {
                // Размещаем стены вокруг пустого центра
                arena[y][x] = this.CELL_TYPES.WALL;
                arena[y][x + 2] = this.CELL_TYPES.WALL;
                arena[y + 2][x] = this.CELL_TYPES.WALL;
                arena[y + 2][x + 2] = this.CELL_TYPES.WALL;
                break;
            }
            attempts--;
        }
    }

    canPlaceHollowSquare(arena, x, y) {
        return arena[y][x] === this.CELL_TYPES.EMPTY &&
               arena[y][x + 2] === this.CELL_TYPES.EMPTY &&
               arena[y + 2][x] === this.CELL_TYPES.EMPTY &&
               arena[y + 2][x + 2] === this.CELL_TYPES.EMPTY;
    }

    // Линия из 3-5 блоков
    placeLine(arena, size) {
        let attempts = 50;
        while (attempts > 0) {
            const length = 3 + Math.floor(Math.random() * 3);
            const horizontal = Math.random() < 0.5;
            
            let x, y;
            if (horizontal) {
                x = 2 + Math.floor(Math.random() * (size - length - 3));
                y = 2 + Math.floor(Math.random() * (size - 4));
            } else {
                x = 2 + Math.floor(Math.random() * (size - 4));
                y = 2 + Math.floor(Math.random() * (size - length - 3));
            }
            
            if (this.canPlaceLine(arena, x, y, length, horizontal)) {
                for (let i = 0; i < length; i++) {
                    if (horizontal) {
                        arena[y][x + i] = this.CELL_TYPES.WALL;
                    } else {
                        arena[y + i][x] = this.CELL_TYPES.WALL;
                    }
                }
                break;
            }
            attempts--;
        }
    }

    canPlaceLine(arena, x, y, length, horizontal) {
        for (let i = 0; i < length; i++) {
            const checkX = horizontal ? x + i : x;
            const checkY = horizontal ? y : y + i;
            if (arena[checkY][checkX] !== this.CELL_TYPES.EMPTY) {
                return false;
            }
        }
        return true;
    }

    // Паттерн "крест"
    createCrossPattern(arena, size) {
        const center = Math.floor(size / 2);
        const armLength = 3;
        
        // Горизонтальная линия
        for (let x = center - armLength; x <= center + armLength; x++) {
            if (x > 0 && x < size - 1) {
                arena[center][x] = this.CELL_TYPES.WALL;
            }
        }
        
        // Вертикальная линия
        for (let y = center - armLength; y <= center + armLength; y++) {
            if (y > 0 && y < size - 1) {
                arena[y][center] = this.CELL_TYPES.WALL;
            }
        }
    }

    // Паттерн "рамка"
    createFramePattern(arena, size) {
        const margin = 4;
        for (let y = margin; y < size - margin; y++) {
            for (let x = margin; x < size - margin; x++) {
                if (x === margin || x === size - margin - 1 || 
                    y === margin || y === size - margin - 1) {
                    arena[y][x] = this.CELL_TYPES.WALL;
                }
            }
        }
    }

    // Паттерн "углы"
    createCornerPattern(arena, size) {
        const cornerSize = 3;
        const positions = [
            {x: 3, y: 3}, // левый верхний
            {x: size - 3 - cornerSize, y: 3}, // правый верхний
            {x: 3, y: size - 3 - cornerSize}, // левый нижний
            {x: size - 3 - cornerSize, y: size - 3 - cornerSize} // правый нижний
        ];
        
        for (const pos of positions) {
            for (let dy = 0; dy < cornerSize; dy++) {
                for (let dx = 0; dx < cornerSize; dx++) {
                    arena[pos.y + dy][pos.x + dx] = this.CELL_TYPES.WALL;
                }
            }
        }
    }

    // Рекурсивное деление для лабиринта
    recursiveDivision(arena, x, y, width, height) {
        if (width < 5 || height < 5) return;
        
        const horizontal = width < height || (width === height && Math.random() < 0.5);
        
        if (horizontal) {
            // Горизонтальная стена
            const wallY = y + 2 + Math.floor(Math.random() * (height - 4)) * 2;
            for (let i = x; i < x + width; i++) {
                arena[wallY][i] = this.CELL_TYPES.WALL;
            }
            
            // Проход в стене
            const passageX = x + Math.floor(Math.random() * Math.floor(width / 2)) * 2 + 1;
            arena[wallY][passageX] = this.CELL_TYPES.EMPTY;
            
            // Рекурсивно делим части
            this.recursiveDivision(arena, x, y, width, wallY - y);
            this.recursiveDivision(arena, x, wallY + 1, width, height - (wallY - y + 1));
        } else {
            // Вертикальная стена
            const wallX = x + 2 + Math.floor(Math.random() * (width - 4)) * 2;
            for (let i = y; i < y + height; i++) {
                arena[i][wallX] = this.CELL_TYPES.WALL;
            }
            
            // Проход в стене
            const passageY = y + Math.floor(Math.random() * Math.floor(height / 2)) * 2 + 1;
            arena[passageY][wallX] = this.CELL_TYPES.EMPTY;
            
            // Рекурсивно делим части
            this.recursiveDivision(arena, x, y, wallX - x, height);
            this.recursiveDivision(arena, wallX + 1, y, width - (wallX - x + 1), height);
        }
    }

    // Специальный тип: Спираль
    generateSpiralArena(size) {
        const arena = this.createEmptyArena(size);
        
        let x = 1, y = 1;
        let dx = 1, dy = 0;
        const spiralLength = Math.floor((size - 2) * (size - 2) * 0.3);
        
        for (let i = 0; i < spiralLength; i++) {
            arena[y][x] = this.CELL_TYPES.WALL;
            
            const nextX = x + dx;
            const nextY = y + dy;
            
            // Поворот спирали
            if (nextX <= 0 || nextX >= size - 1 || nextY <= 0 || nextY >= size - 1 ||
                arena[nextY][nextX] === this.CELL_TYPES.WALL) {
                // Поворот по часовой стрелке
                const temp = dx;
                dx = -dy;
                dy = temp;
            }
            
            x += dx;
            y += dy;
        }
        
        this.setSpawnPoints(arena, size);
        return { arena, size };
    }

    // Специальный тип: Арена (стены только по периметру)
    generateArenaType(size) {
        const arena = this.createEmptyArena(size);
        
        // Добавляем проходы в стенах
        const passageCount = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < passageCount; i++) {
            const side = Math.floor(Math.random() * 4);
            let x, y;
            
            switch(side) {
                case 0: // верх
                    x = 2 + Math.floor(Math.random() * (size - 4));
                    y = 0;
                    break;
                case 1: // право
                    x = size - 1;
                    y = 2 + Math.floor(Math.random() * (size - 4));
                    break;
                case 2: // низ
                    x = 2 + Math.floor(Math.random() * (size - 4));
                    y = size - 1;
                    break;
                case 3: // лево
                    x = 0;
                    y = 2 + Math.floor(Math.random() * (size - 4));
                    break;
            }
            
            arena[y][x] = this.CELL_TYPES.EMPTY;
        }
        
        this.setSpawnPoints(arena, size);
        return { arena, size };
    }

    // Специальный тип: Острова
    generateIslandsArena(size) {
        const arena = this.createEmptyArena(size);
        
        const islandCount = 3 + Math.floor(Math.random() * 2);
        for (let i = 0; i < islandCount; i++) {
            const islandSize = 2 + Math.floor(Math.random() * 3);
            const centerX = 3 + Math.floor(Math.random() * (size - 6));
            const centerY = 3 + Math.floor(Math.random() * (size - 6));
            
            for (let dy = -islandSize; dy <= islandSize; dy++) {
                for (let dx = -islandSize; dx <= islandSize; dx++) {
                    const x = centerX + dx;
                    const y = centerY + dy;
                    
                    if (x > 0 && x < size - 1 && y > 0 && y < size - 1 &&
                        Math.abs(dx) + Math.abs(dy) <= islandSize) {
                        arena[y][x] = this.CELL_TYPES.WALL;
                    }
                }
            }
        }
        
        this.setSpawnPoints(arena, size);
        return { arena, size };
    }

    // Специальный тип: Тоннели
    generateTunnelsArena(size) {
        const arena = this.createEmptyArena(size);
        
        // Создаем параллельные коридоры
        const tunnelCount = 2 + Math.floor(Math.random() * 2);
        const tunnelWidth = Math.floor((size - 2) / (tunnelCount + 1));
        
        for (let i = 1; i <= tunnelCount; i++) {
            const y = i * tunnelWidth;
            
            // Горизонтальный тоннель
            for (let x = 1; x < size - 1; x++) {
                if (y < size - 1) {
                    arena[y][x] = this.CELL_TYPES.WALL;
                }
            }
            
            // Соединительные перемычки
            const bridgeCount = 2 + Math.floor(Math.random() * 2);
            for (let b = 0; b < bridgeCount; b++) {
                const bridgeX = 2 + Math.floor(Math.random() * (size - 4));
                if (y > 1 && y < size - 2) {
                    arena[y - 1][bridgeX] = this.CELL_TYPES.EMPTY;
                    arena[y + 1][bridgeX] = this.CELL_TYPES.EMPTY;
                }
            }
        }
        
        this.setSpawnPoints(arena, size);
        return { arena, size };
    }

    // Установка точек спавна
    setSpawnPoints(arena, size) {
        // Находим все свободные клетки
        const freeCells = [];
        for (let y = 1; y < size - 1; y++) {
            for (let x = 1; x < size - 1; x++) {
                if (arena[y][x] === this.CELL_TYPES.EMPTY) {
                    freeCells.push({x, y});
                }
            }
        }
        
        if (freeCells.length < 2) {
            console.warn('Недостаточно свободных клеток для спавна');
            // Принудительно создаем места для спавна
            arena[1][1] = this.CELL_TYPES.EMPTY;
            arena[size - 2][size - 2] = this.CELL_TYPES.EMPTY;
            freeCells.push({x: 1, y: 1}, {x: size - 2, y: size - 2});
        }
        
        // Ищем оптимальные позиции для игрока (левый нижний угол)
        let playerSpawn = this.findClosestToCorner(freeCells, 1, size - 2);
        if (!playerSpawn) {
            playerSpawn = freeCells[0]; // Fallback к первой свободной клетке
        }
        
        // Ищем оптимальные позиции для врага (правый верхний угол)
        let enemySpawn = this.findClosestToCorner(freeCells, size - 2, 1);
        if (!enemySpawn || (enemySpawn.x === playerSpawn.x && enemySpawn.y === playerSpawn.y)) {
            // Ищем клетку максимально далеко от игрока
            enemySpawn = this.findFarthestFrom(freeCells, playerSpawn);
        }
        
        // Устанавливаем точки спавна
        arena[playerSpawn.y][playerSpawn.x] = this.CELL_TYPES.PLAYER_SPAWN;
        arena[enemySpawn.y][enemySpawn.x] = this.CELL_TYPES.ENEMY_SPAWN;
    }
    
    // Найти ближайшую клетку к указанному углу
    findClosestToCorner(freeCells, targetX, targetY) {
        let closest = null;
        let minDistance = Infinity;
        
        for (const cell of freeCells) {
            const distance = Math.abs(cell.x - targetX) + Math.abs(cell.y - targetY);
            if (distance < minDistance) {
                minDistance = distance;
                closest = cell;
            }
        }
        
        return closest;
    }
    
    // Найти клетку максимально далеко от указанной точки
    findFarthestFrom(freeCells, fromPoint) {
        let farthest = null;
        let maxDistance = -1;
        
        for (const cell of freeCells) {
            if (cell.x === fromPoint.x && cell.y === fromPoint.y) continue;
            
            const distance = Math.abs(cell.x - fromPoint.x) + Math.abs(cell.y - fromPoint.y);
            if (distance > maxDistance) {
                maxDistance = distance;
                farthest = cell;
            }
        }
        
        return farthest || freeCells[freeCells.length - 1]; // Fallback к последней клетке
    }

    // Валидация арены
    validateArena(arenaData) {
        const { arena, size } = arenaData;
        
        // Проверяем что есть путь между точками спавна
        const playerSpawn = this.findSpawn(arena, size, this.CELL_TYPES.PLAYER_SPAWN);
        const enemySpawn = this.findSpawn(arena, size, this.CELL_TYPES.ENEMY_SPAWN);
        
        if (!playerSpawn || !enemySpawn) {
            console.warn('Не найдены точки спавна');
            return false;
        }
        
        // Проверяем связность
        if (!this.isPathExists(arena, size, playerSpawn, enemySpawn)) {
            console.warn('Нет пути между точками спавна');
            return false;
        }
        
        // Проверяем что минимум 50% поля проходимо
        const passableCells = this.countPassableCells(arena, size);
        const totalCells = (size - 2) * (size - 2); // без учета внешних стен
        
        if (passableCells / totalCells < 0.5) {
            console.warn('Слишком мало проходимых клеток');
            return false;
        }
        
        return true;
    }

    findSpawn(arena, size, spawnType) {
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                if (arena[y][x] === spawnType) {
                    return {x, y};
                }
            }
        }
        return null;
    }

    isPathExists(arena, size, start, end) {
        const visited = new Set();
        const queue = [{x: start.x, y: start.y}];
        
        while (queue.length > 0) {
            const current = queue.shift();
            const key = `${current.x},${current.y}`;
            
            if (visited.has(key)) continue;
            visited.add(key);
            
            if (current.x === end.x && current.y === end.y) {
                return true;
            }
            
            // Проверяем соседей
            const directions = [{dx: 0, dy: -1}, {dx: 0, dy: 1}, {dx: -1, dy: 0}, {dx: 1, dy: 0}];
            for (const dir of directions) {
                const newX = current.x + dir.dx;
                const newY = current.y + dir.dy;
                
                if (newX >= 0 && newX < size && newY >= 0 && newY < size &&
                    arena[newY][newX] !== this.CELL_TYPES.WALL &&
                    !visited.has(`${newX},${newY}`)) {
                    queue.push({x: newX, y: newY});
                }
            }
        }
        
        return false;
    }

    countPassableCells(arena, size) {
        let count = 0;
        for (let y = 1; y < size - 1; y++) {
            for (let x = 1; x < size - 1; x++) {
                if (arena[y][x] !== this.CELL_TYPES.WALL) {
                    count++;
                }
            }
        }
        return count;
    }
}
