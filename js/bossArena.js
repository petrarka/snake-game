// Специальный генератор арены для босса
export class BossArenaGenerator {
    constructor() {
        this.CELL_TYPES = {
            EMPTY: 0,
            WALL: 1,
            PLAYER_SPAWN: 2,
            ENEMY_SPAWN: 3,
            FOOD: 4
        };
    }

    // Генерация большой арены для босса с модифицированными препятствиями
    generateBossArena() {
        const size = 30; // Большая арена для босса
        const arena = this.createEmptyArena(size);
        
        // Создаем сложную структуру препятствий
        this.createBossObstacles(arena, size);
        this.setSpawnPoints(arena, size);
        
        return { arena, size };
    }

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

    createBossObstacles(arena, size) {
        // Создаем минимальные препятствия для более свободной арены
        this.createMinimalObstacles(arena, size);
        
        // Добавляем несколько стратегических укрытий
        this.createStrategicShelters(arena, size);
        
        // Создаем небольшие острова препятствий
        this.createSmallObstacleIslands(arena, size);
    }

    // Центральная крепость в середине арены
    createCentralFortress(arena, size) {
        const centerX = Math.floor(size / 2);
        const centerY = Math.floor(size / 2);
        const fortressSize = 6;
        
        // Создаем крестообразную крепость
        for (let y = centerY - fortressSize; y <= centerY + fortressSize; y++) {
            for (let x = centerX - 2; x <= centerX + 2; x++) {
                if (x > 0 && x < size - 1 && y > 0 && y < size - 1) {
                    arena[y][x] = this.CELL_TYPES.WALL;
                }
            }
        }
        
        for (let x = centerX - fortressSize; x <= centerX + fortressSize; x++) {
            for (let y = centerY - 2; y <= centerY + 2; y++) {
                if (x > 0 && x < size - 1 && y > 0 && y < size - 1) {
                    arena[y][x] = this.CELL_TYPES.WALL;
                }
            }
        }
        
        // Создаем проходы в крепости
        arena[centerY][centerX - fortressSize + 1] = this.CELL_TYPES.EMPTY;
        arena[centerY][centerX + fortressSize - 1] = this.CELL_TYPES.EMPTY;
        arena[centerY - fortressSize + 1][centerX] = this.CELL_TYPES.EMPTY;
        arena[centerY + fortressSize - 1][centerX] = this.CELL_TYPES.EMPTY;
    }

    // Угловые бастионы для тактического позиционирования
    createCornerBastions(arena, size) {
        const bastionSize = 4;
        const offset = 6;
        
        const positions = [
            { x: offset, y: offset },
            { x: size - offset - bastionSize, y: offset },
            { x: offset, y: size - offset - bastionSize },
            { x: size - offset - bastionSize, y: size - offset - bastionSize }
        ];
        
        for (const pos of positions) {
            // Создаем L-образный бастион
            for (let dy = 0; dy < bastionSize; dy++) {
                for (let dx = 0; dx < bastionSize; dx++) {
                    if ((dx === 0 || dy === 0) && !(dx === bastionSize - 1 && dy === bastionSize - 1)) {
                        arena[pos.y + dy][pos.x + dx] = this.CELL_TYPES.WALL;
                    }
                }
            }
        }
    }

    // Лабиринтные проходы между основными структурами
    createMazePaths(arena, size) {
        // Создаем несколько извилистых коридоров
        const pathCount = 3;
        
        for (let i = 0; i < pathCount; i++) {
            let startX, startY, endX, endY;
            
            if (i === 0) {
                // Горизонтальный путь через верхнюю часть
                startX = 2;
                startY = 8;
                endX = size - 3;
                endY = 8;
            } else if (i === 1) {
                // Вертикальный путь через левую часть
                startX = 8;
                startY = 2;
                endX = 8;
                endY = size - 3;
            } else {
                // Диагональный путь
                startX = 3;
                startY = size - 4;
                endX = size - 4;
                endY = 3;
            }
            
            this.createWindingPath(arena, size, startX, startY, endX, endY);
        }
    }

    createWindingPath(arena, size, startX, startY, endX, endY) {
        let currentX = startX;
        let currentY = startY;
        
        while (Math.abs(currentX - endX) > 1 || Math.abs(currentY - endY) > 1) {
            // Создаем стены по бокам пути
            const directions = [
                { dx: 0, dy: -1 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 1, dy: 0 }
            ];
            
            for (const dir of directions) {
                const wallX = currentX + dir.dx;
                const wallY = currentY + dir.dy;
                
                if (wallX > 0 && wallX < size - 1 && wallY > 0 && wallY < size - 1 &&
                    arena[wallY][wallX] === this.CELL_TYPES.EMPTY &&
                    Math.random() < 0.7) {
                    arena[wallY][wallX] = this.CELL_TYPES.WALL;
                }
            }
            
            // Движемся к цели с некоторой случайностью
            const dx = endX - currentX;
            const dy = endY - currentY;
            
            if (Math.abs(dx) > Math.abs(dy)) {
                currentX += dx > 0 ? 1 : -1;
                if (Math.random() < 0.3) {
                    currentY += dy > 0 ? 1 : (dy < 0 ? -1 : 0);
                }
            } else {
                currentY += dy > 0 ? 1 : -1;
                if (Math.random() < 0.3) {
                    currentX += dx > 0 ? 1 : (dx < 0 ? -1 : 0);
                }
            }
            
            currentX = Math.max(1, Math.min(size - 2, currentX));
            currentY = Math.max(1, Math.min(size - 2, currentY));
        }
    }

    // Коридоры-ловушки где можно попасть в засаду
    createTrapCorridors(arena, size) {
        const corridorCount = 2;
        
        for (let i = 0; i < corridorCount; i++) {
            const isHorizontal = i % 2 === 0;
            const position = 4 + i * 8;
            
            if (isHorizontal) {
                // Горизонтальный коридор с узкими проходами
                for (let x = 3; x < size - 3; x++) {
                    if (arena[position][x] === this.CELL_TYPES.EMPTY) {
                        arena[position - 1][x] = this.CELL_TYPES.WALL;
                        arena[position + 1][x] = this.CELL_TYPES.WALL;
                        
                        // Создаем проходы каждые 6 клеток
                        if (x % 6 === 0) {
                            arena[position - 1][x] = this.CELL_TYPES.EMPTY;
                            arena[position + 1][x] = this.CELL_TYPES.EMPTY;
                        }
                    }
                }
            } else {
                // Вертикальный коридор
                for (let y = 3; y < size - 3; y++) {
                    if (arena[y][position] === this.CELL_TYPES.EMPTY) {
                        arena[y][position - 1] = this.CELL_TYPES.WALL;
                        arena[y][position + 1] = this.CELL_TYPES.WALL;
                        
                        if (y % 6 === 0) {
                            arena[y][position - 1] = this.CELL_TYPES.EMPTY;
                            arena[y][position + 1] = this.CELL_TYPES.EMPTY;
                        }
                    }
                }
            }
        }
    }

    // Острова препятствий разбросанные по арене
    createObstacleIslands(arena, size) {
        const islandCount = 8;
        
        for (let i = 0; i < islandCount; i++) {
            const centerX = 5 + Math.floor(Math.random() * (size - 10));
            const centerY = 5 + Math.floor(Math.random() * (size - 10));
            const islandType = Math.floor(Math.random() * 3);
            
            switch (islandType) {
                case 0:
                    this.createSquareIsland(arena, centerX, centerY, size);
                    break;
                case 1:
                    this.createPlusIsland(arena, centerX, centerY, size);
                    break;
                case 2:
                    this.createCircularIsland(arena, centerX, centerY, size);
                    break;
            }
        }
    }

    createSquareIsland(arena, centerX, centerY, arenaSize) {
        const size = 2 + Math.floor(Math.random() * 2);
        
        for (let dy = -size; dy <= size; dy++) {
            for (let dx = -size; dx <= size; dx++) {
                const x = centerX + dx;
                const y = centerY + dy;
                
                if (x > 0 && x < arenaSize - 1 && y > 0 && y < arenaSize - 1 &&
                    arena[y][x] === this.CELL_TYPES.EMPTY &&
                    (Math.abs(dx) === size || Math.abs(dy) === size)) {
                    arena[y][x] = this.CELL_TYPES.WALL;
                }
            }
        }
    }

    createPlusIsland(arena, centerX, centerY, arenaSize) {
        const armLength = 2;
        
        // Горизонтальная линия
        for (let dx = -armLength; dx <= armLength; dx++) {
            const x = centerX + dx;
            if (x > 0 && x < arenaSize - 1 && arena[centerY][x] === this.CELL_TYPES.EMPTY) {
                arena[centerY][x] = this.CELL_TYPES.WALL;
            }
        }
        
        // Вертикальная линия
        for (let dy = -armLength; dy <= armLength; dy++) {
            const y = centerY + dy;
            if (y > 0 && y < arenaSize - 1 && arena[y][centerX] === this.CELL_TYPES.EMPTY) {
                arena[y][centerX] = this.CELL_TYPES.WALL;
            }
        }
    }

    createCircularIsland(arena, centerX, centerY, arenaSize) {
        const radius = 2;
        
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const x = centerX + dx;
                const y = centerY + dy;
                
                if (x > 0 && x < arenaSize - 1 && y > 0 && y < arenaSize - 1 &&
                    arena[y][x] === this.CELL_TYPES.EMPTY &&
                    Math.abs(dx) + Math.abs(dy) === radius) {
                    arena[y][x] = this.CELL_TYPES.WALL;
                }
            }
        }
    }

    // Установка точек спавна для босс-битвы
    setSpawnPoints(arena, size) {
        // Игрок спавнится в левом нижнем углу
        const playerX = 3;
        const playerY = size - 4;
        this.clearAreaForSpawn(arena, playerX, playerY, size);
        arena[playerY][playerX] = this.CELL_TYPES.PLAYER_SPAWN;
        
        // Босс спавнится в правом верхнем углу
        const bossX = size - 4;
        const bossY = 3;
        this.clearAreaForSpawn(arena, bossX, bossY, size);
        arena[bossY][bossX] = this.CELL_TYPES.ENEMY_SPAWN;
    }

    clearAreaForSpawn(arena, centerX, centerY, size) {
        // Очищаем область 3x3 вокруг точки спавна
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const x = centerX + dx;
                const y = centerY + dy;
                
                if (x > 0 && x < size - 1 && y > 0 && y < size - 1) {
                    arena[y][x] = this.CELL_TYPES.EMPTY;
                }
            }
        }
    }

    // Минимальные препятствия для свободной арены
    createMinimalObstacles(arena, size) {
        const centerX = Math.floor(size / 2);
        const centerY = Math.floor(size / 2);
        
        // Создаем небольшое центральное укрытие (крест 5x5)
        for (let i = -2; i <= 2; i++) {
            if (centerX + i > 0 && centerX + i < size - 1) {
                arena[centerY][centerX + i] = this.CELL_TYPES.WALL;
            }
            if (centerY + i > 0 && centerY + i < size - 1) {
                arena[centerY + i][centerX] = this.CELL_TYPES.WALL;
            }
        }
    }

    // Стратегические укрытия в углах
    createStrategicShelters(arena, size) {
        const shelterSize = 2;
        const offset = 8;
        
        const positions = [
            { x: offset, y: offset },
            { x: size - offset - shelterSize, y: offset },
            { x: offset, y: size - offset - shelterSize },
            { x: size - offset - shelterSize, y: size - offset - shelterSize }
        ];
        
        for (const pos of positions) {
            // Создаем простые квадратные укрытия
            for (let dy = 0; dy < shelterSize; dy++) {
                for (let dx = 0; dx < shelterSize; dx++) {
                    if (pos.x + dx > 0 && pos.x + dx < size - 1 && 
                        pos.y + dy > 0 && pos.y + dy < size - 1) {
                        arena[pos.y + dy][pos.x + dx] = this.CELL_TYPES.WALL;
                    }
                }
            }
        }
    }

    // Небольшие острова препятствий
    createSmallObstacleIslands(arena, size) {
        const islandCount = 4; // Уменьшено количество
        
        for (let i = 0; i < islandCount; i++) {
            const centerX = 8 + Math.floor(Math.random() * (size - 16));
            const centerY = 8 + Math.floor(Math.random() * (size - 16));
            
            // Создаем только маленькие одиночные препятствия
            if (arena[centerY][centerX] === this.CELL_TYPES.EMPTY) {
                arena[centerY][centerX] = this.CELL_TYPES.WALL;
            }
        }
    }
}
