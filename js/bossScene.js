import { BossArenaGenerator } from './bossArena.js';
import { Snake } from './snake.js';
import { BossSnakeAI } from './bossAI.js';
import { FoodManager, FoodEffects } from './food.js';

// Класс босс-змеи с улучшенными характеристиками
export class BossSnake extends Snake {
    constructor(scene, x, y, level = 1) {
        // Золотой цвет для босса
        super(scene, x, y, 0xFFD700, false);
        
        this.level = level;
        
        // Увеличиваем стартовый размер босса
        const startSize = 8 + level * 2;
        for (let i = 0; i < startSize - 1; i++) {
            this.grow(1);
        }
        
        // Увеличиваем скорость босса
        const speedMultiplier = 1.3 + level * 0.2;
        this.setSpeedMultiplier(speedMultiplier);
        
        console.log(`🐉 Создан босс уровня ${level}: размер ${startSize}, скорость x${speedMultiplier}`);
    }
    
}

// Сцена босс-битвы
export class BossScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BossScene' });
        
        // Игровые объекты
        this.arena = null;
        this.arenaSize = 0;
        this.playerSnake = null;
        this.bossSnake = null;
        this.bossAI = null;
        this.foodManager = null;
        this.foodEffects = null;
        
        // UI и состояние игры
        this.score = 0;
        this.level = 1;
        this.isGameOver = false;
        this.isPaused = false;
        this.gameTimer = 0;
        this.battleDuration = 120000; // 2 минуты на босс-битву
        
        // Графические объекты
        this.arenaSprites = [];
        this.uiElements = {};
        
        // Камера и масштаб
        this.cameraZoom = 0.8; // Уменьшенный зум для большой арены
        this.cellSize = 20;
        
        // Данные для возврата на мета-карту
        this.returnData = null;
        this.gameState = null;
        this.isReturning = false;
        this.initialScore = 0;
        this.playerStats = null;
    }

    init(data) {
        this.level = data.level || 1;
        this.returnData = data;
        this.battleDuration = 120000; // Фиксированные 2 минуты для босса
        
        if (data.initialScore !== undefined) {
            this.initialScore = data.initialScore;
        }
        
        if (data.gameState) {
            this.gameState = data.gameState;
        }
        
        if (data.playerStats) {
            this.playerStats = { ...data.playerStats };
            console.log('Характеристики игрока в босс-битве:', this.playerStats);
        }
    }

    preload() {
        this.createTextures();
    }

    create() {
        this.setupGame();
        this.createArena();
        this.setupSystems();
        this.createSnakes();
        this.createUI();
        this.setupControls();
        this.setupCamera();
        
        this.gameTimer = 0;
        this.isGameOver = false;
        this.isReturning = false;
        this.score = this.initialScore;
    }

    createTextures() {
        // Создаем текстуры для стен
        this.add.graphics()
            .fillStyle(0x8B4513)
            .fillRect(0, 0, this.cellSize, this.cellSize)
            .generateTexture('wall', this.cellSize, this.cellSize);
    }

    setupGame() {
        // Генерируем большую арену для босса
        const generator = new BossArenaGenerator();
        const arenaData = generator.generateBossArena();
        this.arena = arenaData.arena;
        this.arenaSize = arenaData.size;
        
        // Вычисляем смещение для центрирования арены сразу после генерации
        const gameWidth = this.game.config.width;
        const gameHeight = this.game.config.height;
        this.arenaOffsetX = (gameWidth - this.arenaSize * this.cellSize) / 2;
        this.arenaOffsetY = (gameHeight - this.arenaSize * this.cellSize) / 2;
        
        console.log(`Создана босс-арена ${this.arenaSize}x${this.arenaSize} для уровня ${this.level}`);
        console.log(`Смещение арены: X=${this.arenaOffsetX}, Y=${this.arenaOffsetY}`);
    }

    createArena() {
        this.arenaSprites = [];
        
        // Получаем размеры игрового окна
        const gameWidth = this.game.config.width;
        const gameHeight = this.game.config.height;
        
        // Создаем фон арены (смещение уже вычислено в setupGame)
        this.add.rectangle(
            gameWidth / 2,
            gameHeight / 2,
            this.arenaSize * this.cellSize,
            this.arenaSize * this.cellSize,
            0x1a1a2e
        );
        
        // Создаем стены
        for (let y = 0; y < this.arenaSize; y++) {
            this.arenaSprites[y] = [];
            for (let x = 0; x < this.arenaSize; x++) {
                const cellType = this.arena[y][x];
                
                if (cellType === 1) { // WALL
                    const wall = this.add.rectangle(
                        this.arenaOffsetX + x * this.cellSize + this.cellSize / 2,
                        this.arenaOffsetY + y * this.cellSize + this.cellSize / 2,
                        this.cellSize - 2,
                        this.cellSize - 2,
                        0x8B4513
                    );
                    wall.setStrokeStyle(2, 0x654321);
                    this.arenaSprites[y][x] = wall;
                }
            }
        }
    }

    createSnakes() {
        // Находим позиции спавна
        const playerSpawn = this.findSpawnPosition(2); // PLAYER_SPAWN
        const bossSpawn = this.findSpawnPosition(3); // ENEMY_SPAWN
        
        if (!playerSpawn || !bossSpawn) {
            console.error('Не найдены позиции спавна!');
            return;
        }
        
        // Создаем змейку игрока
        this.playerSnake = new Snake(this, playerSpawn.x, playerSpawn.y, 0x00ff00, true);
        
        // Применяем характеристики от событий
        if (this.playerStats) {
            this.applyPlayerStats();
        }
        
        // Создаем босс-змею
        this.bossSnake = new BossSnake(this, bossSpawn.x, bossSpawn.y, this.level);
        
        // Создаем ИИ для босса
        this.bossAI = new BossSnakeAI(this.bossSnake, this.arena, this.arenaSize);
        
        // Очищаем маркеры спавна из арены
        this.arena[playerSpawn.y][playerSpawn.x] = 0;
        this.arena[bossSpawn.y][bossSpawn.x] = 0;
    }

    findSpawnPosition(spawnType) {
        for (let y = 0; y < this.arenaSize; y++) {
            for (let x = 0; x < this.arenaSize; x++) {
                if (this.arena[y][x] === spawnType) {
                    return {x, y};
                }
            }
        }
        return null;
    }

    setupSystems() {
        // Система еды
        this.foodManager = new FoodManager(this, this.arena, this.arenaSize);
        this.foodManager.setMaxFood(5 + this.level); // Больше еды для босс-битвы
        
        // Система эффектов
        this.foodEffects = new FoodEffects(this);
        
        // Спавним начальную еду
        for (let i = 0; i < 5; i++) {
            this.foodManager.spawnFood();
        }
    }

    createUI() {
        const centerX = this.scale.width / 2;
        const uiY = 5;  // Еще выше на экране
        
        // Создаем контейнер для всех UI элементов по центру
        const uiContainer = this.add.container(centerX, uiY);
        
        // Счет
        this.uiElements.scoreText = this.add.text(-240, 0, 'Счет: 0', {
            fontSize: '18px',
            fill: '#fff',
            fontWeight: 'bold'
        });
        this.uiElements.scoreText.setOrigin(0.5);
        
        // Уровень босса
        this.uiElements.levelText = this.add.text(-120, 0, `БОСС ${this.level}`, {
            fontSize: '18px',
            fill: '#FFD700',
            fontWeight: 'bold'
        });
        this.uiElements.levelText.setOrigin(0.5);
        
        // Таймер
        this.uiElements.timerText = this.add.text(0, 0, 'Время: 120', {
            fontSize: '18px',
            fill: '#fff',
            fontWeight: 'bold'
        });
        this.uiElements.timerText.setOrigin(0.5);
        
        // Длина змейки игрока
        this.uiElements.lengthText = this.add.text(120, 0, 'Длина: 1', {
            fontSize: '18px',
            fill: '#fff',
            fontWeight: 'bold'
        });
        this.uiElements.lengthText.setOrigin(0.5);
        
        // Добавляем элементы в контейнер
        uiContainer.add([
            this.uiElements.scoreText,
            this.uiElements.levelText, 
            this.uiElements.timerText,
            this.uiElements.lengthText
        ]);
        
        // Характеристики игрока (отдельно, под основными элементами)
        this.uiElements.statsText = this.add.text(centerX, uiY + 20, '', {
            fontSize: '14px',
            fill: '#ffff88',
            fontWeight: 'bold'
        });
        this.uiElements.statsText.setOrigin(0.5);
        
        // Инструкции
        this.uiElements.instructionsText = this.add.text(20, this.scale.height - 60, 
            'WASD/Стрелки - движение, ESC - пауза, R - перезапуск', {
            fontSize: '14px',
            fill: '#aaa'
        });
        
        // Сообщения о событиях
        this.uiElements.eventText = this.add.text(this.scale.width / 2, 100, '', {
            fontSize: '24px',
            fill: '#ffff00',
            fontWeight: 'bold'
        });
        this.uiElements.eventText.setOrigin(0.5);
        
        // UI элементы устанавливаем в фиксированную позицию камеры
        Object.values(this.uiElements).forEach(element => {
            element.setScrollFactor(0);
        });
    }

    setupControls() {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D,ESC,R');
        
        // Обработка ввода для змейки
        this.input.keyboard.on('keydown', (event) => {
            if (this.isGameOver || this.isPaused) return;
            
            switch(event.code) {
                case 'ArrowUp':
                case 'KeyW':
                    this.playerSnake.setDirection(0, -1);
                    break;
                case 'ArrowDown':
                case 'KeyS':
                    this.playerSnake.setDirection(0, 1);
                    break;
                case 'ArrowLeft':
                case 'KeyA':
                    this.playerSnake.setDirection(-1, 0);
                    break;
                case 'ArrowRight':
                case 'KeyD':
                    this.playerSnake.setDirection(1, 0);
                    break;
            }
        });
        
        // Пауза
        this.wasd.ESC.on('down', () => {
            this.togglePause();
        });
        
        // Перезапуск
        this.wasd.R.on('down', () => {
            if (this.isGameOver) {
                this.restartBattle();
            }
        });
    }

    setupCamera() {
        // Получаем размеры игрового окна
        const gameWidth = this.game.config.width;
        const gameHeight = this.game.config.height;
        
        // Устанавливаем камеру на весь экран
        this.cameras.main.setBounds(0, 0, gameWidth, gameHeight);
        
        // Центрируем камеру на арене
        this.cameras.main.centerOn(gameWidth / 2, gameHeight / 2);
        this.cameras.main.setZoom(this.cameraZoom);
    }

    update(time, delta) {
        if (this.isPaused || this.isGameOver) return;
        
        // Обновляем таймер
        this.gameTimer += delta;
        const remainingTime = Math.max(0, Math.ceil((this.battleDuration - this.gameTimer) / 1000));
        this.uiElements.timerText.setText(`Время: ${remainingTime}`);
        
        // Проверяем окончание времени
        if (this.gameTimer >= this.battleDuration) {
            this.endBattle('time_up');
            return;
        }
        
        // Обновляем системы
        this.updateSnakes(time);
        this.updateFood(time);
        this.updateEffects();
        this.checkCollisions();
        this.updateUI();
    }

    updateSnakes(time) {
        // Обновляем змейку игрока
        if (this.playerSnake && this.playerSnake.isAlive) {
            this.playerSnake.update(time);
        }
        
        // Обновляем босса и его ИИ
        if (this.bossSnake && this.bossSnake.isAlive) {
            this.bossSnake.update(time);
            this.bossAI.update(time, this.playerSnake, this.foodManager.getFoodPositions());
        }
    }

    updateFood(time) {
        this.foodManager.update(time);
    }

    updateEffects() {
        this.foodEffects.update();
    }

    checkCollisions() {
        if (!this.playerSnake.isAlive) return;
        
        // Проверяем столкновения игрока со стенами
        if (this.playerSnake.checkCollisionWithWalls(this.arena, this.arenaSize)) {
            if (!this.foodEffects.hasEffect(this.playerSnake, 'phase_through')) {
                this.playerSnake.die();
                this.endBattle('wall_collision');
                return;
            }
        }
        
        // Проверяем самостолкновение игрока
        if (this.playerSnake.checkSelfCollision()) {
            if (this.foodEffects.hasEffect(this.playerSnake, 'shield')) {
                this.foodEffects.consumeShield(this.playerSnake);
                this.showEventMessage('🛡️ Щит: прыжок через себя!', 2000);
                this.addScore(50);
            } else {
                this.playerSnake.die();
                this.endBattle('self_collision');
                return;
            }
        }
        
        // Проверяем столкновения с боссом
        if (this.bossSnake.isAlive) {
            const playerHead = this.playerSnake.getHead();
            const bossHead = this.bossSnake.getHead();
            
            // Проверка головного столкновения
            if (playerHead.x === bossHead.x && playerHead.y === bossHead.y) {
                // Головное столкновение с боссом
                if (this.playerSnake.getLength() > this.bossSnake.getLength()) {
                    // Игрок больше - убиваем босса
                    this.bossSnake.die();
                    this.addScore(1000);
                    this.endBattle('boss_defeated');
                    return;
                } else {
                    // Босс больше или равен - игрок получает урон
                    if (this.foodEffects.hasEffect(this.playerSnake, 'shield')) {
                        this.foodEffects.consumeShield(this.playerSnake);
                        this.showEventMessage('🛡️ Щит защитил от босса!', 2000);
                        this.addScore(100);
                    } else {
                        this.playerSnake.die();
                        this.endBattle('boss_collision');
                        return;
                    }
                }
            } else {
                // Проверка столкновения с телом босса
                if (this.playerSnake.checkCollisionWithSnakeBody(this.bossSnake)) {
                    if (this.foodEffects.hasEffect(this.playerSnake, 'shield')) {
                        this.foodEffects.consumeShield(this.playerSnake);
                        this.showEventMessage('🛡️ Щит защитил!', 2000);
                        this.addScore(75);
                    } else {
                        this.playerSnake.die();
                        this.endBattle('boss_collision');
                        return;
                    }
                }
            }
        }
        
        // Проверяем столкновения босса со стенами
        if (this.bossSnake.isAlive) {
            if (this.bossSnake.checkCollisionWithWalls(this.arena, this.arenaSize)) {
                // Босс врезался в стену - умирает
                this.bossSnake.die();
                this.addScore(500);
                this.endBattle('boss_defeated');
                return;
            }
            
            // Проверка самостолкновения босса
            if (this.bossSnake.checkSelfCollision()) {
                this.bossSnake.die();
                this.addScore(500);
                this.endBattle('boss_defeated');
                return;
            }
        }
        
        // Проверяем сбор еды игроком
        const collectedFood = this.foodManager.checkCollisions(this.playerSnake);
        for (const food of collectedFood) {
            this.collectFood(food);
        }
        
        // Проверяем сбор еды боссом
        if (this.bossSnake.isAlive) {
            const bossCollectedFood = this.foodManager.checkCollisions(this.bossSnake);
            for (const food of bossCollectedFood) {
                this.collectBossFood(food);
            }
        }
    }

    collectFood(food) {
        const config = food.config;
        
        // Растем
        this.playerSnake.grow(config.growthAmount);
        
        // Добавляем очки
        let points = config.points;
        if (this.foodEffects.hasEffect(this.playerSnake, 'double_points')) {
            points *= 2;
        }
        this.addScore(points);
        
        // Применяем эффект
        if (config.effect) {
            this.foodEffects.applyEffect(this.playerSnake, config.effect);
            this.showEventMessage(`${config.symbol} ${this.getEffectMessage(config.effect)}`, 2000);
        }
    }

    collectBossFood(food) {
        const config = food.config;
        
        // Босс растет медленнее
        if (Math.random() < 0.5) {
            this.bossSnake.grow(config.growthAmount);
        }
    }

    getEffectMessage(effect) {
        const messages = {
            'speed_boost': 'Ускорение!',
            'slow_enemy': 'Босс замедлился!',
            'shield': 'Щит активирован!',
            'super_growth': 'Супер рост!',
            'double_points': 'Двойные очки!',
            'phase_through': 'Фазирование!'
        };
        return messages[effect] || 'Эффект активирован!';
    }

    addScore(points) {
        this.score += points;
    }

    showEventMessage(message, duration = 2000) {
        if (!this.uiElements || !this.uiElements.eventText) {
            return;
        }
        
        this.uiElements.eventText.setText(message);
        
        this.tweens.add({
            targets: this.uiElements.eventText,
            alpha: 1,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 200,
            yoyo: true,
            onComplete: () => {
                this.time.delayedCall(duration - 400, () => {
                    if (this.uiElements && this.uiElements.eventText) {
                        this.uiElements.eventText.setText('');
                    }
                });
            }
        });
    }

    updateUI() {
        this.uiElements.scoreText.setText(`Счет: ${this.score}`);
        this.uiElements.lengthText.setText(`Длина: ${this.playerSnake.getLength()}`);
        
        // Обновляем характеристики если есть
        if (this.playerStats) {
            const statsText = `🐍 Размер: ${this.playerStats.size} | ⚡ Скорость: x${this.playerStats.speed.toFixed(1)} | 🛡️ Щиты: ${this.playerStats.shield}`;
            this.uiElements.statsText.setText(statsText);
        }
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        
        if (this.isPaused) {
            this.showEventMessage('ПАУЗА', 0);
        } else {
            this.uiElements.eventText.setText('');
        }
    }

    endBattle(reason) {
        if (this.isGameOver) return;
        
        this.isGameOver = true;
        
        // Определяем результат
        let victory = false;
        let message = '';
        
        switch(reason) {
            case 'boss_defeated':
                victory = true;
                message = 'ЭПИЧЕСКАЯ ПОБЕДА! Босс повержен!';
                break;
            case 'time_up':
                victory = this.playerSnake.isAlive && this.score > 500;
                message = victory ? 'ВРЕМЯ ВЫШЛО - ГЕРОИЧЕСКАЯ ПОБЕДА!' : 'ВРЕМЯ ВЫШЛО!';
                break;
            case 'wall_collision':
                message = 'ПОРАЖЕНИЕ! Врезались в стену!';
                break;
            case 'self_collision':
                message = 'ПОРАЖЕНИЕ! Врезались в себя!';
                break;
            case 'boss_collision':
                message = 'ПОРАЖЕНИЕ! Босс оказался сильнее!';
                break;
            default:
                message = 'БОСС-БИТВА ОКОНЧЕНА!';
        }
        
        this.showBattleResults(victory, message);
    }

    showBattleResults(victory, message) {
        this.showEventMessage(message, 0);
        
        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;
        
        const resultContainer = this.add.container(centerX, centerY);
        
        const bg = this.add.rectangle(0, 0, 500, 200, 0x000000, 0.9);
        const resultText = this.add.text(0, -60, message, {
            fontSize: '22px',
            fill: victory ? '#FFD700' : '#ff0000',
            fontWeight: 'bold',
            align: 'center'
        });
        resultText.setOrigin(0.5);
        
        const scoreText = this.add.text(0, -20, `Итоговый счет: ${this.score}`, {
            fontSize: '20px',
            fill: '#fff',
            align: 'center'
        });
        scoreText.setOrigin(0.5);
        
        if (victory) {
            const returnText = this.add.text(0, 20, 'Возвращение на карту через 4 сек...', {
                fontSize: '16px',
                fill: '#aaa',
                align: 'center'
            });
            returnText.setOrigin(0.5);
            resultContainer.add([bg, resultText, scoreText, returnText]);
            
            // Автоматический возврат через 4 секунды
            this.time.delayedCall(4000, () => {
                this.returnToWorldMap(victory);
            });
        } else {
            const instructionText = this.add.text(0, 30, 'R - повторить, ESC - вернуться на карту', {
                fontSize: '16px',
                fill: '#aaa',
                align: 'center'
            });
            instructionText.setOrigin(0.5);
            resultContainer.add([bg, resultText, scoreText, instructionText]);
            
            // Обработка ввода для завершения
            this.input.keyboard.once('keydown-ESC', () => {
                this.returnToMainMenu();
            });
        }
        
        resultContainer.setScrollFactor(0);
    }

    applyPlayerStats() {
        if (!this.playerStats || !this.playerSnake || !this.foodEffects) {
            return;
        }
        
        const stats = this.playerStats;
        console.log('🎯 Применяем характеристики игрока для босс-битвы:', stats);
        
        // Применяем размер змеи
        if (stats.size > 3) {
            const extraLength = stats.size - 3;
            for (let i = 0; i < extraLength; i++) {
                this.playerSnake.grow(1);
            }
        }
        
        // Применяем скорость змеи
        if (stats.speed !== 1.0) {
            this.playerSnake.setSpeedMultiplier(stats.speed);
        }
        
        // Применяем щиты
        if (stats.shield > 0) {
            for (let i = 0; i < stats.shield; i++) {
                this.foodEffects.applyEffect(this.playerSnake, 'shield');
            }
        }
        
        this.time.delayedCall(100, () => {
            this.showEventMessage(`🎯 БОСС-БИТВА! Размер: ${stats.size}, Скорость: x${stats.speed.toFixed(1)}, Щиты: ${stats.shield}`, 4000);
        });
    }

    restartBattle() {
        this.scene.restart({ 
            level: this.level, 
            ...this.returnData,
            gameState: this.gameState,
            initialScore: this.initialScore,
            playerStats: this.playerStats
        });
    }

    returnToWorldMap(victory) {
        if (this.isReturning) return;
        this.isReturning = true;
        
        this.cleanup();
        
        // Возвращаемся на мета-карту с результатами
        this.scene.start('WorldMap', {
            battleResult: {
                victory,
                score: this.score,
                level: this.level,
                isBoss: true // Флаг что это была босс-битва
            },
            gameState: this.gameState
        });
    }

    returnToMainMenu() {
        if (this.isReturning) return;
        this.isReturning = true;
        
        // Останавливаем всю музыку
        this.sound.stopAll();
        
        this.cleanup();
        
        // Возвращаемся в главное меню
        this.scene.start('MainMenu');
    }

    cleanup() {
        if (this.foodManager) {
            this.foodManager.destroy();
        }
        
        if (this.foodEffects) {
            this.foodEffects.destroy();
        }
        
        if (this.playerSnake) {
            this.playerSnake.destroy();
        }
        
        if (this.bossSnake) {
            this.bossSnake.destroy();
        }
    }

    destroy() {
        this.cleanup();
        super.destroy();
    }
}
