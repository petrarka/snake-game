// Улучшенное ИИ для босс-змеи
export class BossSnakeAI {
    constructor(snake, arena, arenaSize) {
        this.snake = snake;
        this.arena = arena;
        this.arenaSize = arenaSize;
        this.target = null;
        this.pathfindingCooldown = 0;
        this.aggressiveness = 0.8; // Очень агрессивный босс
        this.lastDirection = {x: 0, y: 0};
        this.playerPredictionHistory = [];
        this.huntMode = 'AGGRESSIVE'; // AGGRESSIVE, AMBUSH, TRAP, CIRCLE
        this.tacticalTimer = 0;
        this.ambushPosition = null;
        this.circleCenter = null;
        this.lastPlayerPosition = null;
        this.consecutiveDirectChanges = 0;
        this.adaptationLevel = 0; // Уровень адаптации к поведению игрока
    }

    update(currentTime, playerSnake, food) {
        if (!this.snake.isAlive || !playerSnake.isAlive) return;

        // Обновляем тактический таймер
        this.tacticalTimer += currentTime - (this.lastUpdateTime || currentTime);
        this.lastUpdateTime = currentTime;

        // Анализируем поведение игрока
        this.analyzePlayerBehavior(playerSnake);

        // Обновляем цель и режим охоты каждые 300мс
        if (currentTime - this.pathfindingCooldown > 300) {
            this.updateHuntingStrategy(playerSnake, food);
            this.pathfindingCooldown = currentTime;
        }

        // Выбираем направление в зависимости от режима
        const direction = this.calculateTacticalDirection(playerSnake, food);
        if (direction) {
            this.snake.setDirection(direction.x, direction.y);
        }
    }

    // Анализ поведения игрока для адаптации
    analyzePlayerBehavior(playerSnake) {
        const currentPos = playerSnake.getHead();
        
        if (this.lastPlayerPosition) {
            const dx = currentPos.x - this.lastPlayerPosition.x;
            const dy = currentPos.y - this.lastPlayerPosition.y;
            
            // Записываем историю движений
            if (dx !== 0 || dy !== 0) {
                this.playerPredictionHistory.push({x: dx, y: dy, time: Date.now()});
                
                // Ограничиваем историю последними 20 движениями
                if (this.playerPredictionHistory.length > 20) {
                    this.playerPredictionHistory.shift();
                }
                
                // Подсчитываем изменения направления
                if (this.playerPredictionHistory.length > 1) {
                    const lastMove = this.playerPredictionHistory[this.playerPredictionHistory.length - 2];
                    if (lastMove.x !== dx || lastMove.y !== dy) {
                        this.consecutiveDirectChanges++;
                    } else {
                        this.consecutiveDirectChanges = 0;
                    }
                }
            }
        }
        
        this.lastPlayerPosition = {...currentPos};
        
        // Адаптируем стратегию на основе поведения игрока
        if (this.consecutiveDirectChanges > 5) {
            this.adaptationLevel = Math.min(3, this.adaptationLevel + 0.1);
        }
    }

    // Предсказание следующей позиции игрока
    predictPlayerNextPosition(playerSnake, stepsAhead = 2) {
        const currentPos = playerSnake.getHead();
        
        if (this.playerPredictionHistory.length < 2) {
            return currentPos;
        }
        
        // Анализируем паттерн движений
        const recentMoves = this.playerPredictionHistory.slice(-5);
        const mostCommonDirection = this.getMostCommonDirection(recentMoves);
        
        let predictedX = currentPos.x;
        let predictedY = currentPos.y;
        
        for (let i = 0; i < stepsAhead; i++) {
            predictedX += mostCommonDirection.x;
            predictedY += mostCommonDirection.y;
            
            // Проверяем границы и препятствия
            if (predictedX < 1 || predictedX >= this.arenaSize - 1 ||
                predictedY < 1 || predictedY >= this.arenaSize - 1 ||
                this.arena[predictedY][predictedX] === 1) {
                break;
            }
        }
        
        return {x: predictedX, y: predictedY};
    }

    getMostCommonDirection(moves) {
        const directionCounts = {};
        
        for (const move of moves) {
            const key = `${move.x},${move.y}`;
            directionCounts[key] = (directionCounts[key] || 0) + 1;
        }
        
        let maxCount = 0;
        let mostCommon = {x: 0, y: 0};
        
        for (const [key, count] of Object.entries(directionCounts)) {
            if (count > maxCount) {
                maxCount = count;
                const [x, y] = key.split(',').map(Number);
                mostCommon = {x, y};
            }
        }
        
        return mostCommon;
    }

    // Обновление стратегии охоты
    updateHuntingStrategy(playerSnake, food) {
        const bossHead = this.snake.getHead();
        const playerHead = playerSnake.getHead();
        const distance = Math.abs(bossHead.x - playerHead.x) + Math.abs(bossHead.y - playerHead.y);
        
        // Босс больше не преследует игрока агрессивно
        // Вместо этого он предпочитает собирать еду и патрулировать
        if (food.length > 0) {
            this.huntMode = 'COLLECT_FOOD';
        } else if (distance > 10) {
            this.huntMode = 'PATROL';
        } else {
            this.huntMode = 'AVOID_PLAYER'; // Избегает игрока на близком расстоянии
        }
        
        // Определяем цель в зависимости от режима
        this.updateTargetForMode(playerSnake, food);
    }

    getRandomHuntMode() {
        const modes = ['AGGRESSIVE', 'AMBUSH', 'TRAP', 'CIRCLE'];
        return modes[Math.floor(Math.random() * modes.length)];
    }

    updateTargetForMode(playerSnake, food) {
        switch (this.huntMode) {
            case 'COLLECT_FOOD':
                this.target = this.findClosestFood(food);
                if (!this.target) {
                    // Если еды нет, переходим в режим патрулирования
                    this.huntMode = 'PATROL';
                    this.target = this.getPatrolTarget();
                }
                break;
                
            case 'PATROL':
                this.target = this.getPatrolTarget();
                break;
                
            case 'AVOID_PLAYER':
                this.target = this.getAvoidanceTarget(playerSnake);
                break;
                
            default:
                // Резервная цель - безопасное место для патрулирования
                this.target = this.getPatrolTarget();
        }
    }

    // Поиск позиции для засады
    findAmbushPosition(playerSnake) {
        const playerHead = playerSnake.getHead();
        const possibleAmbushes = [];
        
        // Ищем узкие проходы рядом с игроком
        for (let y = Math.max(1, playerHead.y - 8); y < Math.min(this.arenaSize - 1, playerHead.y + 8); y++) {
            for (let x = Math.max(1, playerHead.x - 8); x < Math.min(this.arenaSize - 1, playerHead.x + 8); x++) {
                if (this.arena[y][x] === 0 && this.isNarrowPassage(x, y)) {
                    const distance = Math.abs(x - playerHead.x) + Math.abs(y - playerHead.y);
                    possibleAmbushes.push({x, y, distance});
                }
            }
        }
        
        // Выбираем ближайшую засаду
        if (possibleAmbushes.length > 0) {
            possibleAmbushes.sort((a, b) => a.distance - b.distance);
            return possibleAmbushes[0];
        }
        
        return playerHead;
    }

    findTrapPosition(playerSnake) {
        const playerHead = playerSnake.getHead();
        const bossHead = this.snake.getHead();
        
        // Ищем позицию, которая блокирует выход игрока
        const escapeRoutes = this.getPlayerEscapeRoutes(playerSnake);
        
        if (escapeRoutes.length > 0) {
            // Блокируем самый популярный маршрут побега
            const targetRoute = escapeRoutes[0];
            return {x: targetRoute.x, y: targetRoute.y};
        }
        
        return playerHead;
    }

    getCirclePosition(playerSnake) {
        const playerHead = playerSnake.getHead();
        const bossHead = this.snake.getHead();
        
        if (!this.circleCenter) {
            this.circleCenter = {...playerHead};
        }
        
        // Движемся по кругу вокруг игрока
        const radius = 5;
        const angle = (Date.now() / 1000) % (2 * Math.PI);
        
        const targetX = Math.round(this.circleCenter.x + radius * Math.cos(angle));
        const targetY = Math.round(this.circleCenter.y + radius * Math.sin(angle));
        
        return {x: targetX, y: targetY};
    }

    // Вспомогательные методы
    isPlayerInNarrowSpace(playerSnake) {
        const playerHead = playerSnake.getHead();
        let freeDirections = 0;
        
        const directions = [{x: 0, y: -1}, {x: 0, y: 1}, {x: -1, y: 0}, {x: 1, y: 0}];
        
        for (const dir of directions) {
            const newX = playerHead.x + dir.x;
            const newY = playerHead.y + dir.y;
            
            if (newX > 0 && newX < this.arenaSize - 1 && 
                newY > 0 && newY < this.arenaSize - 1 &&
                this.arena[newY][newX] === 0) {
                freeDirections++;
            }
        }
        
        return freeDirections <= 2;
    }

    isNarrowPassage(x, y) {
        let wallCount = 0;
        const directions = [{x: 0, y: -1}, {x: 0, y: 1}, {x: -1, y: 0}, {x: 1, y: 0}];
        
        for (const dir of directions) {
            const checkX = x + dir.x;
            const checkY = y + dir.y;
            
            if (checkX < 0 || checkX >= this.arenaSize || 
                checkY < 0 || checkY >= this.arenaSize ||
                this.arena[checkY][checkX] === 1) {
                wallCount++;
            }
        }
        
        return wallCount >= 2;
    }

    getPlayerEscapeRoutes(playerSnake) {
        const playerHead = playerSnake.getHead();
        const escapeRoutes = [];
        
        const directions = [{x: 0, y: -1}, {x: 0, y: 1}, {x: -1, y: 0}, {x: 1, y: 0}];
        
        for (const dir of directions) {
            const routeX = playerHead.x + dir.x * 3;
            const routeY = playerHead.y + dir.y * 3;
            
            if (routeX > 0 && routeX < this.arenaSize - 1 && 
                routeY > 0 && routeY < this.arenaSize - 1) {
                escapeRoutes.push({x: routeX, y: routeY});
            }
        }
        
        return escapeRoutes;
    }

    findClosestFood(food) {
        const bossHead = this.snake.getHead();
        let closestFood = null;
        let minDistance = Infinity;
        
        for (const foodItem of food) {
            const distance = Math.abs(bossHead.x - foodItem.x) + Math.abs(bossHead.y - foodItem.y);
            if (distance < minDistance) {
                minDistance = distance;
                closestFood = foodItem;
            }
        }
        
        return closestFood;
    }

    // Получение цели для патрулирования
    getPatrolTarget() {
        const bossHead = this.snake.getHead();
        
        // Простое патрулирование - движемся к случайной точке в радиусе
        const patrolRadius = 8;
        const attempts = 10;
        
        for (let i = 0; i < attempts; i++) {
            const targetX = bossHead.x + (Math.random() - 0.5) * patrolRadius * 2;
            const targetY = bossHead.y + (Math.random() - 0.5) * patrolRadius * 2;
            
            // Проверяем, что цель находится в допустимых границах
            if (targetX > 1 && targetX < this.arenaSize - 1 && 
                targetY > 1 && targetY < this.arenaSize - 1 &&
                this.arena[Math.floor(targetY)] && 
                this.arena[Math.floor(targetY)][Math.floor(targetX)] === 0) {
                
                return {x: Math.floor(targetX), y: Math.floor(targetY)};
            }
        }
        
        // Если не удалось найти подходящую цель, остаемся на месте
        return bossHead;
    }

    // Получение цели для избегания игрока
    getAvoidanceTarget(playerSnake) {
        const bossHead = this.snake.getHead();
        const playerHead = playerSnake.getHead();
        
        // Вычисляем направление от игрока
        const avoidanceDistance = 8;
        const dx = bossHead.x - playerHead.x;
        const dy = bossHead.y - playerHead.y;
        
        // Нормализуем направление
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance === 0) {
            // Если мы на той же позиции, выбираем случайное направление
            return this.getPatrolTarget();
        }
        
        const normalizedDx = dx / distance;
        const normalizedDy = dy / distance;
        
        // Целевая позиция - подальше от игрока
        const targetX = Math.floor(bossHead.x + normalizedDx * avoidanceDistance);
        const targetY = Math.floor(bossHead.y + normalizedDy * avoidanceDistance);
        
        // Проверяем границы и препятствия
        if (targetX > 1 && targetX < this.arenaSize - 1 && 
            targetY > 1 && targetY < this.arenaSize - 1 &&
            this.arena[targetY] && this.arena[targetY][targetX] === 0) {
            
            return {x: targetX, y: targetY};
        }
        
        // Если прямое избегание невозможно, ищем обходной путь
        return this.getPatrolTarget();
    }

    // Главный метод расчета направления
    calculateTacticalDirection(playerSnake, food) {
        if (!this.target) {
            // Если нет цели, движемся случайно но безопасно
            return this.getRandomSafeDirection();
        }

        const bossHead = this.snake.getHead();
        const dx = this.target.x - bossHead.x;
        const dy = this.target.y - bossHead.y;

        // Определяем приоритетные направления
        const directions = [];
        
        if (Math.abs(dx) > Math.abs(dy)) {
            // Горизонтальное движение приоритетнее
            if (dx > 0) directions.push({x: 1, y: 0});
            if (dx < 0) directions.push({x: -1, y: 0});
            if (dy > 0) directions.push({x: 0, y: 1});
            if (dy < 0) directions.push({x: 0, y: -1});
        } else {
            // Вертикальное движение приоритетнее
            if (dy > 0) directions.push({x: 0, y: 1});
            if (dy < 0) directions.push({x: 0, y: -1});
            if (dx > 0) directions.push({x: 1, y: 0});
            if (dx < 0) directions.push({x: -1, y: 0});
        }

        // Пробуем направления по приоритету с учетом тактики
        for (const dir of directions) {
            if (this.isSafeDirection(dir, playerSnake)) {
                // Добавляем случайность в движение для непредсказуемости
                if (this.huntMode === 'AMBUSH' && Math.random() < 0.3) {
                    continue; // Иногда пропускаем оптимальное направление для засады
                }
                return dir;
            }
        }

        // Если ни одно направление к цели не безопасно, ищем любое безопасное
        return this.getRandomSafeDirection(playerSnake);
    }

    isSafeDirection(direction, playerSnake = null) {
        const head = this.snake.getHead();
        const newX = head.x + direction.x;
        const newY = head.y + direction.y;

        // Проверка границ с запасом
        if (newX <= 0 || newX >= this.arenaSize - 1 || newY <= 0 || newY >= this.arenaSize - 1) {
            return false;
        }

        // Проверка стен
        if (this.arena[newY] && this.arena[newY][newX] === 1) {
            return false;
        }

        // Проверка столкновения с собственным телом
        for (let i = 0; i < this.snake.body.length - 1; i++) {
            const segment = this.snake.body[i];
            if (segment.x === newX && segment.y === newY) {
                return false;
            }
        }

        // Проверка столкновения с игроком (не позволяем боссу проходить сквозь игрока)
        if (playerSnake && playerSnake.isAlive) {
            for (const segment of playerSnake.body) {
                if (segment.x === newX && segment.y === newY) {
                    return false;
                }
            }
        }

        // Проверка движения назад
        const currentDir = this.snake.direction;
        if (direction.x === -currentDir.x && direction.y === -currentDir.y && this.snake.body.length > 1) {
            return false;
        }

        // Дополнительная проверка: избегаем тупиков (проверяем на 2 клетки вперед)
        if (!this.hasEscapeRoute(newX, newY)) {
            return false;
        }

        return true;
    }

    getRandomSafeDirection(playerSnake = null) {
        const directions = [
            {x: 0, y: -1}, // вверх
            {x: 0, y: 1},  // вниз
            {x: -1, y: 0}, // влево
            {x: 1, y: 0}   // вправо
        ];

        // Перемешиваем направления
        for (let i = directions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [directions[i], directions[j]] = [directions[j], directions[i]];
        }

        // Возвращаем первое безопасное направление
        for (const dir of directions) {
            if (this.isSafeDirection(dir, playerSnake)) {
                return dir;
            }
        }

        // Если нет безопасных направлений, продолжаем в том же направлении
        return this.snake.direction;
    }

    // Проверка наличия путей отступления
    hasEscapeRoute(x, y) {
        let freeDirections = 0;
        const directions = [{x: 0, y: -1}, {x: 0, y: 1}, {x: -1, y: 0}, {x: 1, y: 0}];
        
        for (const dir of directions) {
            const checkX = x + dir.x;
            const checkY = y + dir.y;
            
            // Проверяем, что клетка свободна и не на границе
            if (checkX > 0 && checkX < this.arenaSize - 1 && 
                checkY > 0 && checkY < this.arenaSize - 1 &&
                this.arena[checkY] && this.arena[checkY][checkX] === 0) {
                
                // Проверяем, не занята ли клетка телом змеи
                let occupied = false;
                for (const segment of this.snake.body) {
                    if (segment.x === checkX && segment.y === checkY) {
                        occupied = true;
                        break;
                    }
                }
                
                if (!occupied) {
                    freeDirections++;
                }
            }
        }
        
        // Если есть хотя бы 2 свободных направления, считаем безопасным
        return freeDirections >= 2;
    }

    // Настройка агрессивности босса
    setAggressiveness(level) {
        this.aggressiveness = Math.max(0, Math.min(1, level));
    }
}
