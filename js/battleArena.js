import { ArenaGenerator } from './arenaGenerator.js';
import { Snake, SnakeAI } from './snake.js';
import { FoodManager, FoodEffects } from './food.js';

// Сцена боевой арены для змейка-геймплея
export class BattleArena extends Phaser.Scene {
    constructor() {
        super({ key: 'BattleArena' });
        
        // Игровые объекты
        this.arena = null;
        this.arenaSize = 0;
        this.playerSnake = null;
        this.enemySnakes = [];
        this.enemyAI = [];
        this.foodManager = null;
        this.foodEffects = null;
        
        // UI и состояние игры
        this.score = 0;
        this.level = 1;
        this.isGameOver = false;
        this.isPaused = false;
        this.gameTimer = 0;
        this.battleDuration = 60000; // 60 секунд на бой
        
        // Графические объекты
        this.arenaSprites = [];
        this.uiElements = {};
        
        // Камера и масштаб
        this.cameraZoom = 1;
        this.cellSize = 20;
        
        // Данные для возврата на мета-карту
        this.returnData = null;
        this.gameState = null;
        this.isReturning = false; // Флаг для предотвращения повторного возврата
        this.initialScore = 0; // Начальные очки при входе в комнату
        this.playerStats = null; // Характеристики игрока с мета-карты
    }

    init(data) {
        // Получаем данные от мета-карты
        this.level = data.level || 1;
        this.returnData = data;
        this.battleDuration = (data.duration || 60) * 1000;
        
        // Получаем начальный счет для рестарта
        if (data.initialScore !== undefined) {
            this.initialScore = data.initialScore;
        }
        
        // Сохраняем состояние игры для возврата
        if (data.gameState) {
            this.gameState = data.gameState;
        }
        
        // Получаем характеристики игрока
        if (data.playerStats) {
            this.playerStats = { ...data.playerStats };
            console.log('Характеристики игрока в битве:', this.playerStats);
        }
    }

    preload() {
        // Создаем простые текстуры процедурно
        this.createTextures();
    }

    create() {
        this.setupGame();
        this.createArena();
        this.setupSystems(); // Перенесено перед createSnakes()
        this.createSnakes();
        this.createUI();
        this.setupControls();
        this.setupCamera();
        
        // Запуск игрового цикла
        this.gameTimer = 0;
        this.isGameOver = false;
        this.isReturning = false; // Сбрасываем флаг возврата
        
        // Устанавливаем счет - либо начальный при первом входе, либо сброшенный при рестарте
        this.score = this.initialScore;
    }

    createTextures() {
        // Создаем текстуры для стен и других элементов
        this.add.graphics()
            .fillStyle(0x8B4513)
            .fillRect(0, 0, this.cellSize, this.cellSize)
            .generateTexture('wall', this.cellSize, this.cellSize);
    }

    setupGame() {
        // Генерируем арену
        const generator = new ArenaGenerator();
        const arenaData = generator.generateArena(this.level);
        this.arena = arenaData.arena;
        this.arenaSize = arenaData.size;
        
        // Вычисляем смещение для центрирования арены сразу после генерации
        const gameWidth = this.game.config.width;
        const gameHeight = this.game.config.height;
        this.arenaOffsetX = (gameWidth - this.arenaSize * this.cellSize) / 2;
        this.arenaOffsetY = (gameHeight - this.arenaSize * this.cellSize) / 2;
        
        console.log(`Создана арена ${this.arenaSize}x${this.arenaSize} для уровня ${this.level}`);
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
            0x2a2a2a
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
        const enemySpawn = this.findSpawnPosition(3); // ENEMY_SPAWN
        
        if (!playerSpawn || !enemySpawn) {
            console.error('Не найдены позиции спавна!');
            return;
        }
        
        // Создаем змейку игрока
        this.playerSnake = new Snake(this, playerSpawn.x, playerSpawn.y, 0x00ff00, true);
        
        // Применяем характеристики от событий
        if (this.playerStats) {
            this.applyPlayerStats();
        }
        
        // Создаем вражеские змейки (количество зависит от уровня)
        const enemyCount = Math.min(this.level, 3);
        this.enemySnakes = [];
        this.enemyAI = [];
        
        for (let i = 0; i < enemyCount; i++) {
            // Для дополнительных врагов ищем свободные позиции
            let spawnPos = enemySpawn;
            if (i > 0) {
                spawnPos = this.findNearbyFreePosition(enemySpawn, 3);
            }
            
            if (spawnPos) {
                const enemyColor = [0xff4444, 0xffaa00, 0xff44ff][i % 3];
                const enemySnake = new Snake(this, spawnPos.x, spawnPos.y, enemyColor, false);
                const ai = new SnakeAI(enemySnake, this.arena, this.arenaSize);
                
                // Настраиваем агрессивность в зависимости от уровня
                ai.setAggressiveness(0.2 + this.level * 0.1);
                
                this.enemySnakes.push(enemySnake);
                this.enemyAI.push(ai);
            }
        }
        
        // Очищаем маркеры спавна из арены
        this.arena[playerSpawn.y][playerSpawn.x] = 0;
        this.arena[enemySpawn.y][enemySpawn.x] = 0;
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

    findNearbyFreePosition(center, radius) {
        for (let r = 1; r <= radius; r++) {
            for (let dy = -r; dy <= r; dy++) {
                for (let dx = -r; dx <= r; dx++) {
                    if (Math.abs(dx) + Math.abs(dy) !== r) continue;
                    
                    const x = center.x + dx;
                    const y = center.y + dy;
                    
                    if (x >= 0 && x < this.arenaSize && y >= 0 && y < this.arenaSize &&
                        this.arena[y][x] === 0) {
                        return {x, y};
                    }
                }
            }
        }
        return null;
    }

    setupSystems() {
        // Передаем артефакты игрока в менеджер еды
        let playerArtifacts = null;
        if (this.gameState && this.gameState.playerArtifacts) {
            // Восстанавливаем артефакты из состояния игры (синхронно)
            try {
                // Импортируем модуль динамически и создаем артефакты
                import('./artifacts.js').then(({ PlayerArtifacts }) => {
                    const artifacts = new PlayerArtifacts();
                    artifacts.loadSaveData(this.gameState.playerArtifacts);
                    // Обновляем артефакты в уже созданном менеджере еды
                    if (this.foodManager) {
                        this.foodManager.updateArtifacts(artifacts);
                    }
                });
            } catch (error) {
                console.error('Ошибка загрузки артефактов:', error);
            }
        }
        
        // Система еды (пока без артефактов, они будут добавлены асинхронно)
        this.foodManager = new FoodManager(this, this.arena, this.arenaSize, playerArtifacts);
        this.foodManager.setMaxFood(3 + this.level);
        
        // Система эффектов
        this.foodEffects = new FoodEffects(this);
        
        // Спавним начальную еду
        for (let i = 0; i < 3; i++) {
            this.foodManager.spawnFood();
        }
    }

    createUI() {
        const centerX = this.scale.width / 2;
        const uiY = 15;  // Выше на экране
        
        // Создаем контейнер для всех UI элементов по центру
        const uiContainer = this.add.container(centerX, uiY);
        
        // Счет
        this.uiElements.scoreText = this.add.text(-200, 0, 'Счет: 0', {
            fontSize: '18px',
            fill: '#fff',
            fontWeight: 'bold'
        });
        this.uiElements.scoreText.setOrigin(0.5);
        
        // Уровень  
        this.uiElements.levelText = this.add.text(-80, 0, `Уровень: ${this.level}`, {
            fontSize: '18px',
            fill: '#fff',
            fontWeight: 'bold'
        });
        this.uiElements.levelText.setOrigin(0.5);
        
        // Таймер
        this.uiElements.timerText = this.add.text(40, 0, 'Время: 60', {
            fontSize: '18px',
            fill: '#fff',
            fontWeight: 'bold'
        });
        this.uiElements.timerText.setOrigin(0.5);
        
        // Длина змейки
        this.uiElements.lengthText = this.add.text(160, 0, 'Длина: 1', {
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
        
        // Характеристики игрока из событий (отдельно, под основными элементами)
        this.uiElements.statsText = this.add.text(centerX, uiY + 25, '', {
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
        
        // Начальный зум зависит от размера арены
        if (this.arenaSize > 20) {
            this.cameraZoom = 0.8;
        } else if (this.arenaSize < 18) {
            this.cameraZoom = 1.2;
        }
        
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
        
        // Обновляем вражеских змеек и их AI
        for (let i = 0; i < this.enemySnakes.length; i++) {
            const snake = this.enemySnakes[i];
            const ai = this.enemyAI[i];
            
            if (snake.isAlive) {
                snake.update(time);
                ai.update(time, this.playerSnake, this.foodManager.getFoodPositions());
            }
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
                // Щит позволяет проходить через себя - показываем эффект но не убираем щит
                this.foodEffects.consumeShield(this.playerSnake);
                this.showEventMessage('🛡️ Щит: проход через себя!', 1500);
                this.addScore(25);
            } else {
                this.playerSnake.die();
                this.endBattle('self_collision');
                return;
            }
        }
        
        // Проверяем столкновения с врагами
        for (const enemySnake of this.enemySnakes) {
            if (enemySnake.isAlive) {
                const playerHead = this.playerSnake.getHead();
                const enemyHead = enemySnake.getHead();
                
                // Проверка головного столкновения
                if (playerHead.x === enemyHead.x && playerHead.y === enemyHead.y) {
                    // Если у игрока есть щит - он может проходить через врагов
                    if (this.foodEffects.hasEffect(this.playerSnake, 'shield')) {
                        this.foodEffects.consumeShield(this.playerSnake);
                        this.showEventMessage('🛡️ Щит: проход через врага!', 1500);
                        this.addScore(100);
                        continue; // Продолжаем проверки с другими врагами
                    }
                    
                    // Головное столкновение - побеждает тот, кто длиннее
                    if (this.playerSnake.getLength() > enemySnake.getLength()) {
                        enemySnake.die();
                        this.addScore(100);
                        this.showEventMessage('Победа в поединке!', 1500);
                    } else if (this.playerSnake.getLength() < enemySnake.getLength()) {
                        this.playerSnake.die();
                        this.endBattle('enemy_collision');
                        return;
                    } else {
                        // Равная длина - умирают оба
                        this.playerSnake.die();
                        this.endBattle('draw_collision');
                        return;
                    }
                } else {
                    // Проверка столкновения с телом врага
                    if (this.playerSnake.checkCollisionWithSnakeBody(enemySnake)) {
                        if (this.foodEffects.hasEffect(this.playerSnake, 'shield')) {
                            // Щит позволяет проходить через тело врага
                            this.foodEffects.consumeShield(this.playerSnake);
                            this.showEventMessage('🛡️ Щит: проход через тело!', 1500);
                            this.addScore(50);
                        } else {
                            this.playerSnake.die();
                            this.endBattle('enemy_collision');
                            return;
                        }
                    }
                }
            }
        }
        
        // Проверяем столкновения врагов со стенами и друг с другом
        for (let i = 0; i < this.enemySnakes.length; i++) {
            const snake = this.enemySnakes[i];
            if (!snake.isAlive) continue;
            
            // Столкновение со стенами
            if (snake.checkCollisionWithWalls(this.arena, this.arenaSize)) {
                if (this.foodEffects.hasEffect(snake, 'shield')) {
                    // Щит врага защищает от стен
                    this.foodEffects.consumeShield(snake);
                    this.addScore(25); // Меньше очков, так как враг выжил
                } else {
                    snake.die();
                    this.addScore(50);
                    this.showEventMessage('Враг врезался!', 1000);
                }
            }
            
            // Самостолкновение
            if (snake.checkSelfCollision()) {
                if (this.foodEffects.hasEffect(snake, 'shield')) {
                    // Щит врага позволяет пройти через себя
                    this.foodEffects.consumeShield(snake);
                    this.addScore(15); // Меньше очков, враг использовал щит умно
                } else {
                    snake.die();
                    this.addScore(30);
                }
            }
            
            // Проверка столкновения врага с игроком (только тело)
            const playerHead = this.playerSnake.getHead();
            const snakeHead = snake.getHead();
            
            // Если враг врезался в тело игрока (но не голова в голову)
            if (!(playerHead.x === snakeHead.x && playerHead.y === snakeHead.y)) {
                if (snake.checkCollisionWithSnakeBody(this.playerSnake)) {
                    snake.die();
                    this.addScore(75);
                    this.showEventMessage('Враг врезался в вас!', 1000);
                    continue;
                }
            }
            
            // Столкновение с другими врагами
            for (let j = i + 1; j < this.enemySnakes.length; j++) {
                const otherSnake = this.enemySnakes[j];
                if (!otherSnake.isAlive) continue;
                
                const otherHead = otherSnake.getHead();
                
                // Головное столкновение между врагами
                if (snakeHead.x === otherHead.x && snakeHead.y === otherHead.y) {
                    // Головное столкновение с учетом щитов
                    const snakeHasShield = this.foodEffects.hasEffect(snake, 'shield');
                    const otherHasShield = this.foodEffects.hasEffect(otherSnake, 'shield');
                    
                    if (snakeHasShield && otherHasShield) {
                        // Оба имеют щит - щиты отталкивают друг друга, никто не умирает
                        this.foodEffects.consumeShield(snake);
                        this.foodEffects.consumeShield(otherSnake);
                        this.addScore(20); // Меньше очков за двойную защиту
                    } else if (snakeHasShield) {
                        // Только у первого врага есть щит
                        this.foodEffects.consumeShield(snake);
                        otherSnake.die();
                        this.addScore(35);
                    } else if (otherHasShield) {
                        // Только у второго врага есть щит
                        this.foodEffects.consumeShield(otherSnake);
                        snake.die();
                        this.addScore(35);
                    } else {
                        // Никто не имеет щита - обычная логика
                        if (snake.getLength() > otherSnake.getLength()) {
                            otherSnake.die();
                            this.addScore(40);
                        } else if (snake.getLength() < otherSnake.getLength()) {
                            snake.die();
                            this.addScore(40);
                        } else {
                            // Равная длина - умирают оба
                            snake.die();
                            otherSnake.die();
                            this.addScore(60);
                        }
                    }
                } else {
                    // Столкновение с телом
                    if (snake.checkCollisionWithSnakeBody(otherSnake)) {
                        if (this.foodEffects.hasEffect(snake, 'shield')) {
                            // У первого врага есть щит - он проходит через тело
                            this.foodEffects.consumeShield(snake);
                            this.addScore(20);
                        } else {
                            snake.die();
                            this.addScore(40);
                        }
                    } else if (otherSnake.checkCollisionWithSnakeBody(snake)) {
                        if (this.foodEffects.hasEffect(otherSnake, 'shield')) {
                            // У второго врага есть щит - он проходит через тело
                            this.foodEffects.consumeShield(otherSnake);
                            this.addScore(20);
                        } else {
                            otherSnake.die();
                            this.addScore(40);
                        }
                    }
                }
            }
        }
        
        // Проверяем сбор еды игроком
        const collectedFood = this.foodManager.checkCollisions(this.playerSnake);
        for (const food of collectedFood) {
            this.collectFood(food);
        }
        
        // Проверяем сбор еды врагами
        for (const enemySnake of this.enemySnakes) {
            if (enemySnake.isAlive) {
                const enemyCollectedFood = this.foodManager.checkCollisions(enemySnake);
                for (const food of enemyCollectedFood) {
                    this.collectEnemyFood(enemySnake, food);
                }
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
        
        // Проверяем условие победы (длина змейки)
        if (this.playerSnake.getLength() >= 15 + this.level * 3) {
            this.endBattle('victory');
        }
    }

    collectEnemyFood(enemySnake, food) {
        const config = food.config;
        
        // Враг растет
        enemySnake.grow(config.growthAmount);
        
        // Применяем эффекты для врагов (только некоторые)
        if (config.effect === 'speed_boost') {
            this.foodEffects.applyEffect(enemySnake, config.effect);
        } else if (config.effect === 'shield') {
            this.foodEffects.applyEffect(enemySnake, config.effect);
        }
        
        // Увеличиваем сложность если враги растут слишком быстро
        if (enemySnake.getLength() > 8) {
            this.foodManager.increaseSpawnRate();
        }
    }

    getEffectMessage(effect) {
        const messages = {
            'speed_boost': 'Ускорение!',
            'slow_enemy': 'Враги замедлились!',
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
        // Проверяем что UI элементы созданы
        if (!this.uiElements || !this.uiElements.eventText) {
            console.log('UI не готов для показа сообщения:', message);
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
        
        // Считаем живых врагов
        const aliveEnemies = this.enemySnakes.filter(snake => snake.isAlive).length;
        if (aliveEnemies === 0 && this.enemySnakes.length > 0) {
            this.endBattle('all_enemies_defeated');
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
            case 'victory':
                victory = true;
                message = 'ПОБЕДА! Змейка достигла нужной длины!';
                break;
            case 'time_up':
                victory = this.playerSnake.isAlive && this.score > 100;
                message = victory ? 'ВРЕМЯ ВЫШЛО - ПОБЕДА!' : 'ВРЕМЯ ВЫШЛО!';
                break;
            case 'all_enemies_defeated':
                victory = true;
                message = 'ВСЕ ВРАГИ ПОВЕРЖЕНЫ!';
                break;
            case 'wall_collision':
                message = 'ПОРАЖЕНИЕ! Врезались в стену!';
                break;
            case 'self_collision':
                message = 'ПОРАЖЕНИЕ! Врезались в себя!';
                break;
            case 'enemy_collision':
                message = 'ПОРАЖЕНИЕ! Столкновение с врагом!';
                break;
            case 'draw_collision':
                message = 'НИЧЬЯ! Одинаковая длина при столкновении!';
                break;
            default:
                message = 'БОЙ ОКОНЧЕН!';
        }
        
        this.showBattleResults(victory, message);
    }

    showBattleResults(victory, message) {
        // Показываем результаты
        this.showEventMessage(message, 0);
        
        if (victory) {
            // При победе автоматически возвращаемся на карту через 3 секунды
            const centerX = this.scale.width / 2;
            const centerY = this.scale.height / 2;
            
            const resultContainer = this.add.container(centerX, centerY);
            
            const bg = this.add.rectangle(0, 0, 400, 150, 0x000000, 0.8);
            const resultText = this.add.text(0, -40, message, {
                fontSize: '20px',
                fill: '#00ff00',
                fontWeight: 'bold',
                align: 'center'
            });
            resultText.setOrigin(0.5);
            
            const scoreText = this.add.text(0, 0, `Итоговый счет: ${this.score}`, {
                fontSize: '18px',
                fill: '#fff',
                align: 'center'
            });
            scoreText.setOrigin(0.5);
            
            const returnText = this.add.text(0, 30, 'Возвращение на карту через 3 сек...', {
                fontSize: '14px',
                fill: '#aaa',
                align: 'center'
            });
            returnText.setOrigin(0.5);
            
            resultContainer.add([bg, resultText, scoreText, returnText]);
            resultContainer.setScrollFactor(0);
            
            // Автоматический возврат через 3 секунды
            this.time.delayedCall(3000, () => {
                this.returnToWorldMap(victory);
            });
            
        } else {
            // При поражении показываем опции
            const centerX = this.scale.width / 2;
            const centerY = this.scale.height / 2;
            
            const resultContainer = this.add.container(centerX, centerY);
            
            const bg = this.add.rectangle(0, 0, 400, 200, 0x000000, 0.8);
            const resultText = this.add.text(0, -50, message, {
                fontSize: '20px',
                fill: '#ff0000',
                fontWeight: 'bold',
                align: 'center'
            });
            resultText.setOrigin(0.5);
            
            const scoreText = this.add.text(0, -10, `Итоговый счет: ${this.score}`, {
                fontSize: '18px',
                fill: '#fff',
                align: 'center'
            });
            scoreText.setOrigin(0.5);
            
            const instructionText = this.add.text(0, 30, 'R - повторить, ESC - вернуться на карту', {
                fontSize: '14px',
                fill: '#aaa',
                align: 'center'
            });
            instructionText.setOrigin(0.5);
            
            resultContainer.add([bg, resultText, scoreText, instructionText]);
            resultContainer.setScrollFactor(0);
            
            // Обработка ввода для завершения
            this.input.keyboard.once('keydown-ESC', () => {
                this.returnToMainMenu();
            });
        }
    }

    // Применить характеристики игрока из событий
    applyPlayerStats() {
        if (!this.playerStats || !this.playerSnake) {
            console.log('❌ Характеристики игрока или змейка не найдены');
            return;
        }
        
        // Проверяем, что система эффектов инициализирована
        if (!this.foodEffects) {
            console.log('❌ Система эффектов еды не инициализирована');
            return;
        }
        
        const stats = this.playerStats;
        console.log('🎯 Применяем характеристики игрока:', stats);
        
        // Применяем размер змеи (стартовая длина)
        if (stats.size > 3) {
            const extraLength = stats.size - 3; // 3 - базовый размер
            for (let i = 0; i < extraLength; i++) {
                this.playerSnake.grow(1);
            }
            console.log(`🐍 Змейка выросла на ${extraLength} сегментов`);
        }
        
        // Применяем скорость змеи
        if (stats.speed !== 1.0) {
            const speedMultiplier = stats.speed;
            this.playerSnake.setSpeedMultiplier(speedMultiplier);
            console.log(`⚡ Скорость змейки: x${speedMultiplier}`);
        }
        
        // Применяем щиты
        if (stats.shield > 0) {
            try {
                // Даем игроку щиты в начале битвы
                for (let i = 0; i < stats.shield; i++) {
                    this.foodEffects.applyEffect(this.playerSnake, 'shield');
                }
                console.log(`🛡️ Начальные щиты: ${stats.shield}`);
            } catch (error) {
                console.error('❌ Ошибка при применении щитов:', error);
                console.log('Состояние foodEffects:', this.foodEffects);
            }
        }
        
        // Показываем сообщение с задержкой, чтобы UI успел создаться
        this.time.delayedCall(100, () => {
            this.showEventMessage(`🎯 Бонусы применены! Размер: ${stats.size}, Скорость: x${stats.speed.toFixed(1)}, Щиты: ${stats.shield}`, 3000);
        });
    }

    restartBattle() {
        this.scene.restart({ 
            level: this.level, 
            ...this.returnData,
            gameState: this.gameState,
            initialScore: this.initialScore, // Передаем сохраненный начальный счет
            playerStats: this.playerStats // Сохраняем характеристики при рестарте
        });
    }

    returnToWorldMap(victory) {
        // Проверяем, не происходит ли уже возврат
        if (this.isReturning) return;
        this.isReturning = true;
        
        // Очищаем ресурсы
        this.cleanup();
        
        // Возвращаемся на мета-карту с результатами и сохраненным состоянием
        this.scene.start('WorldMap', {
            battleResult: {
                victory,
                score: this.score,
                level: this.level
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
        // Очищаем все системы
        if (this.foodManager) {
            this.foodManager.destroy();
        }
        
        if (this.foodEffects) {
            this.foodEffects.destroy();
        }
        
        if (this.playerSnake) {
            this.playerSnake.destroy();
        }
        
        this.enemySnakes.forEach(snake => snake.destroy());
        this.enemySnakes = [];
        this.enemyAI = [];
    }

    destroy() {
        this.cleanup();
        super.destroy();
    }
}
