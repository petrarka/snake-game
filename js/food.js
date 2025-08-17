// Система выпечки и еды для змейки
export class Food {
    constructor(scene, x, y, type = 'bread') {
        this.scene = scene;
        this.x = x;
        this.y = y;
        this.type = type;
        this.sprite = null;
        this.isCollected = false;
        
        this.createSprite();
    }

    createSprite() {
        const config = FOOD_CONFIG[this.type];
        
        // Используем смещение арены из сцены
        const offsetX = this.scene.arenaOffsetX || 0;
        const offsetY = this.scene.arenaOffsetY || 0;
        const cellSize = this.scene.cellSize || 20;
        
        this.sprite = this.scene.add.circle(
            offsetX + this.x * cellSize + cellSize / 2, 
            offsetY + this.y * cellSize + cellSize / 2, 
            cellSize * 0.4, 
            config.color
        );
        this.sprite.setStrokeStyle(2, 0x000000);
        
        // Добавляем текстовый символ для лучшей визуализации
        this.textSprite = this.scene.add.text(
            offsetX + this.x * cellSize + cellSize / 2, 
            offsetY + this.y * cellSize + cellSize / 2, 
            config.symbol, 
            { fontSize: '12px', fill: '#fff' }
        );
        this.textSprite.setOrigin(0.5);
        
        // Анимация пульсации
        this.scene.tweens.add({
            targets: [this.sprite, this.textSprite],
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    collect() {
        if (this.isCollected) return null;
        
        this.isCollected = true;
        
        // Эффект сбора
        this.scene.tweens.add({
            targets: [this.sprite, this.textSprite],
            scaleX: 1.5,
            scaleY: 1.5,
            alpha: 0,
            duration: 200,
            ease: 'Back.easeIn',
            onComplete: () => {
                this.destroy();
            }
        });
        
        return FOOD_CONFIG[this.type];
    }

    destroy() {
        if (this.sprite) {
            this.sprite.destroy();
        }
        if (this.textSprite) {
            this.textSprite.destroy();
        }
    }

    getPosition() {
        return {x: this.x, y: this.y};
    }
}

// Конфигурация типов выпечки
export const FOOD_CONFIG = {
    bread: {
        symbol: '🍞',
        color: 0xD2B48C,
        growthAmount: 1,
        points: 10,
        effect: null,
        weight: 50
    },
    croissant: {
        symbol: '🥐',
        color: 0xFFD700,
        growthAmount: 2,
        points: 25,
        effect: 'speed_boost',
        weight: 30
    },
    pretzel: {
        symbol: '🥨',
        color: 0x8B4513,
        growthAmount: 1,
        points: 15,
        effect: 'slow_enemy',
        weight: 25
    },
    donut: {
        symbol: '🍩',
        color: 0xFF69B4,
        growthAmount: 3,
        points: 50,
        effect: 'shield',
        weight: 15
    },
    cake: {
        symbol: '🍰',
        color: 0xFFC0CB,
        growthAmount: 4,
        points: 100,
        effect: 'super_growth',
        weight: 8
    },
    cookie: {
        symbol: '🍪',
        color: 0xDEB887,
        growthAmount: 1,
        points: 20,
        effect: 'double_points',
        weight: 20
    },
    bagel: {
        symbol: '🥯',
        color: 0xCD853F,
        growthAmount: 2,
        points: 30,
        effect: 'phase_through',
        weight: 12
    }
};

// Менеджер еды на арене
export class FoodManager {
    constructor(scene, arena, arenaSize, playerArtifacts = null) {
        this.scene = scene;
        this.arena = arena;
        this.arenaSize = arenaSize;
        this.foodItems = [];
        this.maxFood = 5; // Максимальное количество еды на арене
        this.spawnCooldown = 0;
        this.spawnRate = 3000; // Миллисекунды между спавном еды
        this.playerArtifacts = playerArtifacts; // Ссылка на артефакты игрока
        
        // Применяем эффекты артефактов к базовым параметрам
        this.applyArtifactEffects();
    }

    update(currentTime) {
        // Спавним новую еду если нужно
        if (currentTime - this.spawnCooldown > this.spawnRate && 
            this.foodItems.length < this.maxFood) {
            this.spawnFood();
            this.spawnCooldown = currentTime;
        }

        // Удаляем собранную еду
        this.foodItems = this.foodItems.filter(food => !food.isCollected);
    }

    spawnFood() {
        const freePositions = this.getFreePositions();
        if (freePositions.length === 0) return;

        // Выбираем случайную свободную позицию
        const position = freePositions[Math.floor(Math.random() * freePositions.length)];
        
        // Выбираем тип еды на основе весов
        const foodType = this.selectRandomFoodType();
        
        const food = new Food(this.scene, position.x, position.y, foodType);
        this.foodItems.push(food);
    }

    getFreePositions() {
        const freePositions = [];
        
        for (let y = 1; y < this.arenaSize - 1; y++) {
            for (let x = 1; x < this.arenaSize - 1; x++) {
                // Проверяем что клетка свободна
                if (this.arena[y][x] === 0) { // 0 = EMPTY
                    // Проверяем что там нет еды
                    const hasFood = this.foodItems.some(food => 
                        food.x === x && food.y === y && !food.isCollected
                    );
                    
                    if (!hasFood) {
                        freePositions.push({x, y});
                    }
                }
            }
        }
        
        return freePositions;
    }

    selectRandomFoodType() {
        let availableFoodTypes = FOOD_CONFIG;
        
        // Если у игрока есть "Меню гурмана", спавним только еду с эффектами
        if (this.playerArtifacts && this.playerArtifacts.getCombinedEffects().onlyEffectFood) {
            availableFoodTypes = {};
            for (const [type, config] of Object.entries(FOOD_CONFIG)) {
                if (config.effect) { // Только еда с эффектами
                    availableFoodTypes[type] = config;
                }
            }
            
            // Если нет еды с эффектами, возвращаем хлеб как fallback
            if (Object.keys(availableFoodTypes).length === 0) {
                return 'bread';
            }
        }
        
        const totalWeight = Object.values(availableFoodTypes).reduce((sum, config) => sum + config.weight, 0);
        let random = Math.random() * totalWeight;
        
        for (const [type, config] of Object.entries(availableFoodTypes)) {
            random -= config.weight;
            if (random <= 0) {
                return type;
            }
        }
        
        return 'bread'; // Fallback
    }

    checkCollisions(snake) {
        const head = snake.getHead();
        const collectedFood = [];
        
        for (const food of this.foodItems) {
            if (!food.isCollected && food.x === head.x && food.y === head.y) {
                const foodConfig = food.collect();
                if (foodConfig) {
                    collectedFood.push({
                        type: food.type,
                        config: foodConfig,
                        position: {x: food.x, y: food.y}
                    });
                }
            }
        }
        
        return collectedFood;
    }

    getFoodPositions() {
        return this.foodItems
            .filter(food => !food.isCollected)
            .map(food => ({x: food.x, y: food.y}));
    }

    destroy() {
        this.foodItems.forEach(food => food.destroy());
        this.foodItems = [];
    }

    // Принудительный спавн еды в определенной позиции
    spawnFoodAt(x, y, type = null) {
        if (x < 0 || x >= this.arenaSize || y < 0 || y >= this.arenaSize) return false;
        if (this.arena[y][x] !== 0) return false; // Не пустая клетка
        
        // Проверяем что там нет еды
        const hasFood = this.foodItems.some(food => 
            food.x === x && food.y === y && !food.isCollected
        );
        if (hasFood) return false;
        
        const foodType = type || this.selectRandomFoodType();
        const food = new Food(this.scene, x, y, foodType);
        this.foodItems.push(food);
        return true;
    }

    // Увеличение скорости спавна еды
    increaseSpawnRate() {
        this.spawnRate = Math.max(1000, this.spawnRate - 200);
    }

    // Установка максимального количества еды
    setMaxFood(amount) {
        this.maxFood = Math.max(1, amount);
    }

    // Применить эффекты артефактов к менеджеру еды
    applyArtifactEffects() {
        if (!this.playerArtifacts) return;
        
        const effects = this.playerArtifacts.getCombinedEffects();
        
        // Применяем мультипликаторы
        if (effects.maxFoodMultiplier !== 1.0) {
            this.maxFood = Math.ceil(this.maxFood * effects.maxFoodMultiplier);
        }
        
        if (effects.foodSpawnMultiplier !== 1.0) {
            this.spawnRate = Math.max(500, Math.floor(this.spawnRate / effects.foodSpawnMultiplier));
        }
        
        console.log(`🍞 Эффекты артефактов применены: maxFood=${this.maxFood}, spawnRate=${this.spawnRate}`);
    }

    // Обновить артефакты (для случая когда игрок покупает новые)
    updateArtifacts(playerArtifacts) {
        this.playerArtifacts = playerArtifacts;
        
        // Сбрасываем к базовым значениям и применяем заново
        this.maxFood = 5;
        this.spawnRate = 3000;
        this.applyArtifactEffects();
    }

    // Получить модифицированные очки за еду с учетом артефактов
    getModifiedPoints(basePoints) {
        if (!this.playerArtifacts) return basePoints;
        
        const effects = this.playerArtifacts.getCombinedEffects();
        return Math.floor(basePoints * effects.pointsMultiplier);
    }

    // Получить модифицированную длительность эффекта с учетом артефактов
    getModifiedEffectDuration(baseDuration) {
        if (!this.playerArtifacts) return baseDuration;
        
        const effects = this.playerArtifacts.getCombinedEffects();
        return Math.floor(baseDuration * effects.effectDurationMultiplier);
    }

    // Проверить, является ли еда уникальной (с особыми эффектами)
    isUniqueFoodType(foodType) {
        const uniqueTypes = ['donut', 'cake', 'bagel']; // Еда с особыми эффектами
        return uniqueTypes.includes(foodType);
    }
}

// Система эффектов от еды
export class FoodEffects {
    constructor(scene) {
        this.scene = scene;
        this.activeEffects = new Map();
    }

    applyEffect(snake, effectType, duration = 5000) {
        switch(effectType) {
            case 'speed_boost':
                this.applySpeedBoost(snake, duration);
                break;
            case 'slow_enemy':
                this.applySlowEffect(snake, duration);
                break;
            case 'shield':
                this.applyShield(snake, duration);
                break;
            case 'super_growth':
                this.applySuperGrowth(snake);
                break;
            case 'double_points':
                this.applyDoublePoints(snake, duration);
                break;
            case 'phase_through':
                this.applyPhaseThrough(snake, duration);
                break;
        }
    }

    applySpeedBoost(snake, duration) {
        const originalSpeed = snake.speed;
        snake.setSpeed(originalSpeed * 0.7); // Увеличиваем скорость (меньше время = быстрее)
        
        // Визуальный эффект
        this.addSpeedTrail(snake);
        
        this.scene.time.delayedCall(duration, () => {
            snake.setSpeed(originalSpeed);
            this.removeSpeedTrail(snake);
        });
        
        this.activeEffects.set(snake, 'speed_boost');
    }

    applySlowEffect(snake, duration) {
        // Этот эффект применяется к вражеским змеям через AI
        this.activeEffects.set(snake, 'slow_enemy');
        
        this.scene.time.delayedCall(duration, () => {
            this.activeEffects.delete(snake);
        });
    }

    applyShield(snake, duration = null) {
        // Если уже есть щит, продлеваем его
        if (this.activeEffects.has(snake) && this.activeEffects.get(snake).type === 'shield') {
            const currentShield = this.activeEffects.get(snake);
            if (currentShield.timer) {
                this.scene.time.removeEvent(currentShield.timer);
            }
        }
        
        // Определяем длительность щита
        let shieldDuration = duration;
        if (!shieldDuration) {
            // Если это игрок, используем его характеристики щита
            if (snake === this.scene.playerSnake && this.scene.playerStats) {
                const shieldLevel = this.scene.playerStats.shield || 1;
                shieldDuration = 3000 + (shieldLevel - 1) * 2000; // 3 сек + 2 сек за каждый уровень
            } else {
                shieldDuration = 5000; // Стандартные 5 секунд для еды и врагов
            }
        }
        
        // Визуальный эффект щита
        this.addShieldEffect(snake);
        
        // Устанавливаем эффект с таймером
        const timer = this.scene.time.delayedCall(shieldDuration, () => {
            this.activeEffects.delete(snake);
            this.removeShieldEffect(snake);
        });
        
        this.activeEffects.set(snake, {
            type: 'shield',
            timer: timer,
            duration: shieldDuration,
            startTime: this.scene.time.now
        });
        
        // Устанавливаем флаг проходимости для змеи
        snake.isPhasing = true;
    }

    hasEffect(snake, effectType) {
        const effect = this.activeEffects.get(snake);
        if (effectType === 'shield') {
            return effect && effect.type === 'shield';
        }
        return this.activeEffects.get(snake) === effectType;
    }

    consumeShield(snake) {
        // Больше не удаляем щит сразу - он работает по времени
        // Только показываем визуальный эффект срабатывания
        this.addShieldActivationEffect(snake);
    }

    applySuperGrowth(snake) {
        snake.grow(5); // Растем на 5 сегментов сразу
    }

    applyDoublePoints(snake, duration) {
        this.activeEffects.set(snake, 'double_points');
        
        this.scene.time.delayedCall(duration, () => {
            this.activeEffects.delete(snake);
        });
    }

    applyPhaseThrough(snake, duration) {
        this.activeEffects.set(snake, 'phase_through');
        
        // Визуальный эффект призрачности
        snake.sprites.forEach(sprite => {
            sprite.setAlpha(0.7);
            // Проверяем есть ли метод setTint у спрайта
            if (sprite.setTint) {
                sprite.setTint(0x00ffff);
            }
        });
        
        this.scene.time.delayedCall(duration, () => {
            this.activeEffects.delete(snake);
            snake.sprites.forEach(sprite => {
                sprite.setAlpha(1);
                // Проверяем есть ли метод clearTint у спрайта
                if (sprite.clearTint) {
                    sprite.clearTint();
                }
            });
        });
    }

    addSpeedTrail(snake) {
        // Добавляем эффект следа за змейкой
        if (!snake.speedTrail) {
            snake.speedTrail = [];
        }
    }

    removeSpeedTrail(snake) {
        if (snake.speedTrail) {
            snake.speedTrail.forEach(trail => trail.destroy());
            snake.speedTrail = [];
        }
    }

    addShieldEffect(snake) {
        const head = snake.getHead();
        
        // Используем смещение арены из сцены
        const offsetX = this.scene.arenaOffsetX || 0;
        const offsetY = this.scene.arenaOffsetY || 0;
        const cellSize = this.scene.cellSize || 20;
        
        snake.shieldEffect = this.scene.add.circle(
            offsetX + head.x * cellSize + cellSize / 2,
            offsetY + head.y * cellSize + cellSize / 2,
            cellSize * 0.75,
            0x00ffff,
            0.3
        );
        snake.shieldEffect.setStrokeStyle(2, 0x00ffff);
    }

    removeShieldEffect(snake) {
        if (snake.shieldEffect) {
            snake.shieldEffect.destroy();
            snake.shieldEffect = null;
        }
        // Убираем флаг проходимости
        snake.isPhasing = false;
    }

    addShieldActivationEffect(snake) {
        const head = snake.getHead();
        
        // Используем смещение арены из сцены
        const offsetX = this.scene.arenaOffsetX || 0;
        const offsetY = this.scene.arenaOffsetY || 0;
        const cellSize = this.scene.cellSize || 20;
        
        const centerX = offsetX + head.x * cellSize + cellSize / 2;
        const centerY = offsetY + head.y * cellSize + cellSize / 2;
        
        // Создаем эффект вспышки щита
        const shieldBurst = this.scene.add.circle(
            centerX,
            centerY,
            cellSize * 1.25,
            0x00ffff,
            0.8
        );
        
        // Анимация вспышки
        this.scene.tweens.add({
            targets: shieldBurst,
            scaleX: 2,
            scaleY: 2,
            alpha: 0,
            duration: 300,
            ease: 'Power2',
            onComplete: () => {
                shieldBurst.destroy();
            }
        });
        
        // Добавляем искры вокруг
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const sparkX = centerX + Math.cos(angle) * cellSize * 0.75;
            const sparkY = centerY + Math.sin(angle) * cellSize * 0.75;
            
            const spark = this.scene.add.circle(sparkX, sparkY, 3, 0xffffff);
            
            this.scene.tweens.add({
                targets: spark,
                x: sparkX + Math.cos(angle) * cellSize * 1.5,
                y: sparkY + Math.sin(angle) * cellSize * 1.5,
                alpha: 0,
                duration: 400,
                ease: 'Power2',
                onComplete: () => {
                    spark.destroy();
                }
            });
        }
    }

    update() {
        // Обновляем позиции эффектов
        for (const [snake, effect] of this.activeEffects) {
            if (effect.type === 'shield' && snake.shieldEffect) {
                const head = snake.getHead();
                
                // Используем смещение арены из сцены
                const offsetX = this.scene.arenaOffsetX || 0;
                const offsetY = this.scene.arenaOffsetY || 0;
                const cellSize = this.scene.cellSize || 20;
                
                snake.shieldEffect.setPosition(
                    offsetX + head.x * cellSize + cellSize / 2,
                    offsetY + head.y * cellSize + cellSize / 2
                );
            }
        }
    }

    destroy() {
        // Очищаем все эффекты
        for (const [snake, effect] of this.activeEffects) {
            this.removeShieldEffect(snake);
            this.removeSpeedTrail(snake);
        }
        this.activeEffects.clear();
    }
}
