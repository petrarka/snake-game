// Класс змейки для геймплея
export class Snake {
    constructor(scene, x, y, color = 0x00ff00, isPlayer = true) {
        this.scene = scene;
        this.body = [{x, y}]; // Массив сегментов тела
        this.direction = {x: 0, y: 0}; // Текущее направление
        this.nextDirection = {x: 0, y: 0}; // Следующее направление (для буферизации ввода)
        this.color = color;
        this.isPlayer = isPlayer;
        this.speed = 200; // Миллисекунды между движениями
        this.lastMoveTime = 0;
        this.sprites = [];
        this.isAlive = true;
        this.growthQueue = 0; // Количество сегментов для роста
        this.isPhasing = false; // Флаг проходимости при активном щите
        
        this.createSprites();
    }

    createSprites() {
        this.sprites = [];
        
        // Используем смещение арены из сцены
        const offsetX = this.scene.arenaOffsetX || 0;
        const offsetY = this.scene.arenaOffsetY || 0;
        const cellSize = this.scene.cellSize || 20;
        
        for (let i = 0; i < this.body.length; i++) {
            const segment = this.body[i];
            const sprite = this.scene.add.rectangle(
                offsetX + segment.x * cellSize + cellSize / 2, 
                offsetY + segment.y * cellSize + cellSize / 2, 
                cellSize - 2, cellSize - 2, 
                i === 0 ? this.color : this.adjustColor(this.color, -30)
            );
            sprite.setStrokeStyle(2, 0x000000);
            this.sprites.push(sprite);
        }
    }

    adjustColor(color, adjustment) {
        const r = Math.max(0, Math.min(255, ((color >> 16) & 0xFF) + adjustment));
        const g = Math.max(0, Math.min(255, ((color >> 8) & 0xFF) + adjustment));
        const b = Math.max(0, Math.min(255, (color & 0xFF) + adjustment));
        return (r << 16) | (g << 8) | b;
    }

    setDirection(dx, dy) {
        // Предотвращаем движение назад в себя
        if (this.body.length > 1) {
            const currentDir = this.direction;
            if (dx === -currentDir.x && dy === -currentDir.y) {
                return false;
            }
        }
        
        this.nextDirection = {x: dx, y: dy};
        return true;
    }

    update(currentTime) {
        if (!this.isAlive) return;

        // Проверяем время для движения
        if (currentTime - this.lastMoveTime < this.speed) {
            return;
        }

        // Обновляем направление
        if (this.nextDirection.x !== 0 || this.nextDirection.y !== 0) {
            this.direction = {...this.nextDirection};
        }

        // Если змейка не движется, не обновляем позицию
        if (this.direction.x === 0 && this.direction.y === 0) {
            return;
        }

        this.move();
        this.lastMoveTime = currentTime;
    }

    move() {
        if (!this.isAlive) return;

        // Вычисляем новую позицию головы
        const head = this.body[0];
        const newHead = {
            x: head.x + this.direction.x,
            y: head.y + this.direction.y
        };

        // Добавляем новую голову
        this.body.unshift(newHead);

        // Удаляем хвост (если не растем)
        if (this.growthQueue > 0) {
            this.growthQueue--;
        } else {
            this.body.pop();
        }

        this.updateSprites();
    }

    updateSprites() {
        // Удаляем старые спрайты
        this.sprites.forEach(sprite => sprite.destroy());
        this.sprites = [];

        // Используем смещение арены из сцены
        const offsetX = this.scene.arenaOffsetX || 0;
        const offsetY = this.scene.arenaOffsetY || 0;
        const cellSize = this.scene.cellSize || 20;

        // Создаем новые спрайты
        for (let i = 0; i < this.body.length; i++) {
            const segment = this.body[i];
            const isHead = i === 0;
            const color = isHead ? this.color : this.adjustColor(this.color, -30);
            
            const sprite = this.scene.add.rectangle(
                offsetX + segment.x * cellSize + cellSize / 2, 
                offsetY + segment.y * cellSize + cellSize / 2, 
                cellSize - 2, cellSize - 2, 
                color
            );
            sprite.setStrokeStyle(2, 0x000000);
            
            // Добавляем глаза для головы
            if (isHead) {
                this.addEyes(sprite, segment, offsetX, offsetY);
            }
            
            this.sprites.push(sprite);
        }
    }

    addEyes(headSprite, headPos, offsetX = 0, offsetY = 0) {
        const eyeSize = 3;
        const cellSize = this.scene.cellSize || 20;
        const cellCenter = cellSize / 2;
        const eyeOffset = cellSize * 0.25; // 25% от размера клетки
        
        // Определяем позицию глаз в зависимости от направления
        let eye1X, eye1Y, eye2X, eye2Y;
        
        if (this.direction.x === 1) { // вправо
            eye1X = offsetX + headPos.x * cellSize + cellCenter + eyeOffset;
            eye1Y = offsetY + headPos.y * cellSize + cellCenter - eyeOffset;
            eye2X = offsetX + headPos.x * cellSize + cellCenter + eyeOffset;
            eye2Y = offsetY + headPos.y * cellSize + cellCenter + eyeOffset;
        } else if (this.direction.x === -1) { // влево
            eye1X = offsetX + headPos.x * cellSize + cellCenter - eyeOffset;
            eye1Y = offsetY + headPos.y * cellSize + cellCenter - eyeOffset;
            eye2X = offsetX + headPos.x * cellSize + cellCenter - eyeOffset;
            eye2Y = offsetY + headPos.y * cellSize + cellCenter + eyeOffset;
        } else if (this.direction.y === 1) { // вниз
            eye1X = offsetX + headPos.x * cellSize + cellCenter - eyeOffset;
            eye1Y = offsetY + headPos.y * cellSize + cellCenter + eyeOffset;
            eye2X = offsetX + headPos.x * cellSize + cellCenter + eyeOffset;
            eye2Y = offsetY + headPos.y * cellSize + cellCenter + eyeOffset;
        } else { // вверх или нет направления
            eye1X = offsetX + headPos.x * cellSize + cellCenter - eyeOffset;
            eye1Y = offsetY + headPos.y * cellSize + cellCenter - eyeOffset;
            eye2X = offsetX + headPos.x * cellSize + cellCenter + eyeOffset;
            eye2Y = offsetY + headPos.y * cellSize + cellCenter - eyeOffset;
        }
        
        const eye1 = this.scene.add.circle(eye1X, eye1Y, eyeSize, 0x000000);
        const eye2 = this.scene.add.circle(eye2X, eye2Y, eyeSize, 0x000000);
        
        this.sprites.push(eye1, eye2);
    }

    grow(amount = 1) {
        this.growthQueue += amount;
    }

    checkCollisionWithWalls(arena, arenaSize) {
        const head = this.body[0];
        
        // Проверка границ арены
        if (head.x < 0 || head.x >= arenaSize || head.y < 0 || head.y >= arenaSize) {
            return true;
        }
        
        // Проверка столкновения со стенами
        if (arena[head.y] && arena[head.y][head.x] === 1) { // 1 = WALL
            return true;
        }
        
        return false;
    }

    checkSelfCollision() {
        // Если активен щит - можем проходить через себя
        if (this.isPhasing) {
            return false;
        }
        
        const head = this.body[0];
        
        // Проверяем столкновение головы с телом (начиная с 4-го сегмента)
        for (let i = 4; i < this.body.length; i++) {
            const segment = this.body[i];
            if (head.x === segment.x && head.y === segment.y) {
                return true;
            }
        }
        
        return false;
    }

    checkCollisionWithSnake(otherSnake) {
        // Если активен щит - можем проходить через других змей
        if (this.isPhasing) {
            return false;
        }
        
        const head = this.body[0];
        
        // Проверяем столкновение с телом другой змейки
        for (const segment of otherSnake.body) {
            if (head.x === segment.x && head.y === segment.y) {
                return true;
            }
        }
        
        return false;
    }

    checkCollisionWithSnakeBody(otherSnake) {
        // Если активен щит - можем проходить через тела других змей
        if (this.isPhasing) {
            return false;
        }
        
        const head = this.body[0];
        
        // Проверяем столкновение только с телом другой змейки (не с головой)
        for (let i = 1; i < otherSnake.body.length; i++) {
            const segment = otherSnake.body[i];
            if (head.x === segment.x && head.y === segment.y) {
                return true;
            }
        }
        
        return false;
    }

    die() {
        this.isAlive = false;
        
        // Анимация смерти - делаем змейку полупрозрачной
        this.sprites.forEach(sprite => {
            sprite.setAlpha(0.5);
            // Проверяем есть ли метод setTint у спрайта
            if (sprite.setTint) {
                sprite.setTint(0xff0000); // Красный оттенок
            }
        });
    }

    getHead() {
        return this.body[0];
    }

    getBody() {
        return [...this.body];
    }

    getLength() {
        return this.body.length;
    }

    setSpeed(newSpeed) {
        this.speed = newSpeed;
    }

    setSpeedMultiplier(multiplier) {
        // Базовая скорость - 200мс, применяем множитель (чем больше множитель, тем быстрее змея)
        const baseSpeed = 200;
        // Ограничиваем множитель от 0.1 до 5.0 для безопасности
        const safeMultiplier = Math.max(0.1, Math.min(5.0, multiplier));
        this.speed = Math.max(40, Math.min(1000, baseSpeed / safeMultiplier)); // От 40мс до 1000мс между движениями
        console.log(`Скорость змеи установлена: ${this.speed}мс (множитель: ${safeMultiplier})`);
    }

    destroy() {
        this.sprites.forEach(sprite => sprite.destroy());
        this.sprites = [];
    }
}

// Класс AI для вражеских змей
export class SnakeAI {
    constructor(snake, arena, arenaSize) {
        this.snake = snake;
        this.arena = arena;
        this.arenaSize = arenaSize;
        this.target = null;
        this.pathfindingCooldown = 0;
        this.aggressiveness = 0.3; // Насколько агрессивна змейка (0-1)
        this.lastDirection = {x: 0, y: 0};
    }

    update(currentTime, playerSnake, food) {
        if (!this.snake.isAlive) return;

        // Обновляем цель каждые 500мс
        if (currentTime - this.pathfindingCooldown > 500) {
            this.updateTarget(playerSnake, food);
            this.pathfindingCooldown = currentTime;
        }

        // Определяем направление движения
        const direction = this.calculateDirection();
        if (direction) {
            this.snake.setDirection(direction.x, direction.y);
        }
    }

    updateTarget(playerSnake, food) {
        const head = this.snake.getHead();
        
        // Если рядом есть еда, идем к ней
        if (food.length > 0) {
            let closestFood = null;
            let minDistance = Infinity;
            
            for (const foodItem of food) {
                const distance = Math.abs(head.x - foodItem.x) + Math.abs(head.y - foodItem.y);
                if (distance < minDistance) {
                    minDistance = distance;
                    closestFood = foodItem;
                }
            }
            
            // Если еда близко или мы не агрессивны
            if (minDistance < 10 || Math.random() > this.aggressiveness) {
                this.target = closestFood;
                return;
            }
        }

        // Иначе преследуем игрока (агрессивное поведение)
        if (playerSnake && playerSnake.isAlive && Math.random() < this.aggressiveness) {
            this.target = playerSnake.getHead();
        }
    }

    calculateDirection() {
        if (!this.target) {
            // Случайное движение если нет цели
            return this.getRandomSafeDirection();
        }

        const head = this.snake.getHead();
        const dx = this.target.x - head.x;
        const dy = this.target.y - head.y;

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

        // Пробуем направления по приоритету
        for (const dir of directions) {
            if (this.isSafeDirection(dir)) {
                return dir;
            }
        }

        // Если ни одно направление к цели не безопасно, ищем любое безопасное
        return this.getRandomSafeDirection();
    }

    isSafeDirection(direction) {
        const head = this.snake.getHead();
        const newX = head.x + direction.x;
        const newY = head.y + direction.y;

        // Проверка границ
        if (newX < 0 || newX >= this.arenaSize || newY < 0 || newY >= this.arenaSize) {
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

        // Проверка движения назад
        const currentDir = this.snake.direction;
        if (direction.x === -currentDir.x && direction.y === -currentDir.y && this.snake.body.length > 1) {
            return false;
        }

        return true;
    }

    getRandomSafeDirection() {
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
            if (this.isSafeDirection(dir)) {
                return dir;
            }
        }

        // Если нет безопасных направлений, продолжаем в том же направлении
        return this.snake.direction;
    }

    setAggressiveness(level) {
        this.aggressiveness = Math.max(0, Math.min(1, level));
    }
}
