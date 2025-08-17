import { MapGenerator } from './mapGenerator.js';
import { Player } from './player.js';
import { MapRenderer, UIRenderer } from './renderer.js';
import { RoomSystem } from './roomSystem.js';
import { BattleArena } from './battleArena.js';
import { BossScene } from './bossScene.js';
import { EventSystem } from './eventSystem.js';
import { EventUI } from './eventUI.js';
import { Shop } from './shop.js';
import { ChestSystem } from './chestSystem.js';
import { MainMenu } from './mainMenu.js';
import { StoryScene } from './storyScene.js';
import { VictoryScene } from './victoryScene.js';

export class WorldMap extends Phaser.Scene {
    constructor() {
        super({ key: 'WorldMap' });
        this.mapSize = 5;
        this.tileSize = 105; // Увеличенное расстояние между комнатами
        this.map = [];
        this.connectionManager = null;
        this.player = null;
        this.mapRenderer = null;
        this.uiRenderer = null;
        this.mapGenerator = null;
        this.battleResults = null;
        this.gameState = null; // Для сохранения состояния игры
        this.isBattleStarting = false; // Флаг для предотвращения повторного запуска битвы
        this.totalScore = 0; // Общий счет игрока
        this.eventSystem = null; // Система событий
        this.eventUI = null; // UI для событий
        this.shop = null; // Магазин артефактов
        this.chestSystem = null; // Система сундуков
        this.gameVictoryShown = false; // Флаг показа экрана победы
        this.ambientMusic = null; // Фоновая музыка
        this.bossMusic = null; // Музыка для босс-битв
    }

    init(data) {
        // Получаем результаты битвы если возвращаемся из арены
        if (data && data.battleResult) {
            this.battleResults = data.battleResult;
        }
        
        // Получаем сохраненное состояние игры
        if (data && data.gameState) {
            this.gameState = data.gameState;
        }
    }

    preload() {
        // Создаём простые спрайты процедурно
        this.load.script('webfont', 'https://ajax.googleapis.com/ajax/libs/webfont/1.6.26/webfont.js');
        
        // Загружаем музыкальные файлы
        this.load.audio('ambientMusic', 'music/ambient.mp3');
        this.load.audio('bossMusic', 'music/boss.mp3');
    }

    create() {
        // Сбрасываем флаг запуска битвы
        this.isBattleStarting = false;
        
        // Инициализируем музыку
        this.setupMusic();
        
        if (this.gameState) {
            // Восстанавливаем сохраненное состояние
            this.restoreGameState();
        } else {
            // Создаем новую игру
            this.initializeGame();
        }
        
        this.setupPlayerMoveCallback();
        this.setupDebugCommands(); // Добавляем отладочные команды
        
        // Обрабатываем результаты битвы если есть
        if (this.battleResults) {
            this.processBattleResults(this.battleResults);
            this.battleResults = null;
            // Обновляем UI без запуска боя
            this.updateUIForCurrentRoom();
        } else {
            // Вызываем только для новой игры или при восстановлении без результатов битвы
            this.player.onMoveComplete(); // Первоначальное обновление
            this.updatePlayerStatsDisplay(); // Показываем начальные характеристики
        }
    }

    // Настройка музыкальной системы
    setupMusic() {
        try {
            // Создаем объекты аудио
            this.ambientMusic = this.sound.add('ambientMusic', {
                volume: 0.5,
                loop: true
            });
            
            this.bossMusic = this.sound.add('bossMusic', {
                volume: 0.7,
                loop: true
            });
            
            // Запускаем фоновую музыку
            this.playAmbientMusic();
            
            console.log('🎵 Музыкальная система инициализирована');
        } catch (error) {
            console.warn('⚠️ Ошибка при инициализации музыки:', error);
        }
    }

    // Воспроизвести фоновую музыку
    playAmbientMusic() {
        try {
            // Останавливаем музыку босса если играет
            if (this.bossMusic && this.bossMusic.isPlaying) {
                this.bossMusic.stop();
            }
            
            // Запускаем ambient музыку если она не играет
            if (this.ambientMusic && !this.ambientMusic.isPlaying) {
                this.ambientMusic.play();
                console.log('🎵 Запущена фоновая музыка');
            }
        } catch (error) {
            console.warn('⚠️ Ошибка при воспроизведении фоновой музыки:', error);
        }
    }

    // Воспроизвести музыку для босс-битвы
    playBossMusic() {
        try {
            // Останавливаем фоновую музыку
            if (this.ambientMusic && this.ambientMusic.isPlaying) {
                this.ambientMusic.stop();
            }
            
            // Запускаем музыку босса
            if (this.bossMusic && !this.bossMusic.isPlaying) {
                this.bossMusic.play();
                console.log('🎵 Запущена музыка босс-битвы');
            }
        } catch (error) {
            console.warn('⚠️ Ошибка при воспроизведении музыки босса:', error);
        }
    }

    initializeGame() {
        // Создаём генератор карты
        this.mapGenerator = new MapGenerator(this.mapSize);
        const mapData = this.mapGenerator.generateMap();
        
        this.map = mapData.map;
        this.connectionManager = this.mapGenerator.getConnectionManager();
        
        // Создаём рендерер карты
        this.mapRenderer = new MapRenderer(this, this.mapSize, this.tileSize);
        this.mapRenderer.createMapDisplay();
        this.mapRenderer.drawConnections(this.connectionManager.getConnections());
        
        // Создаём UI
        this.uiRenderer = new UIRenderer(this);
        
        // Создаём игрока
        this.player = new Player(this, mapData.playerStartPos, this.tileSize);
        
        // Создаём систему событий
        this.eventSystem = new EventSystem(this);
        this.eventUI = new EventUI(this);
        
        // Создаём магазин
        this.shop = new Shop(this);
        
        // Создаём систему сундуков
        this.chestSystem = new ChestSystem(this);
    }
    
    restoreGameState() {
        // Восстанавливаем карту и состояние
        this.map = this.gameState.map;
        this.connectionManager = this.gameState.connectionManager;
        this.totalScore = this.gameState.totalScore || 0;
        
        // Создаём рендерер карты
        this.mapRenderer = new MapRenderer(this, this.mapSize, this.tileSize);
        this.mapRenderer.createMapDisplay();
        this.mapRenderer.drawConnections(this.connectionManager.getConnections());
        
        // Восстанавливаем видимые комнаты
        if (this.gameState.visibleRooms) {
            this.mapRenderer.restoreVisibleRooms(this.gameState.visibleRooms, this.map);
        }
        
        // Создаём UI
        this.uiRenderer = new UIRenderer(this);
        
        // Создаём игрока в сохраненной позиции
        this.player = new Player(this, this.gameState.playerPosition, this.tileSize);
        
        // Восстанавливаем характеристики игрока если есть
        if (this.gameState.playerStats) {
            this.player.setSnakeStats(this.gameState.playerStats);
        }
        
        // Восстанавливаем артефакты игрока если есть
        if (this.gameState.playerArtifacts) {
            this.player.getArtifacts().loadSaveData(this.gameState.playerArtifacts);
        }
        
        // Создаём систему событий
        this.eventSystem = new EventSystem(this);
        this.eventUI = new EventUI(this);
        
        // Создаём магазин
        this.shop = new Shop(this);
        
        // Создаём систему сундуков
        this.chestSystem = new ChestSystem(this);
    }
    
    saveGameState() {
        return {
            map: this.map,
            connectionManager: this.connectionManager,
            playerPosition: this.player.getPosition(),
            playerStats: this.player.getSnakeStats(),
            playerArtifacts: this.player.getArtifacts().getSaveData(),
            visibleRooms: this.mapRenderer.getVisibleRooms(),
            totalScore: this.totalScore
        };
    }

    setupPlayerMoveCallback() {
        this.onPlayerMove = (playerPos) => {
            this.enterRoom(playerPos);
            this.mapRenderer.revealAdjacentRooms(playerPos, this.map, this.connectionManager);
        };
    }

    update() {
        if (this.player) {
            this.player.update();
        }
    }

    enterRoom(playerPos) {
        const roomType = this.map[playerPos.y][playerPos.x];
        const message = RoomSystem.getRoomMessage(roomType);
        this.uiRenderer.updateRoomInfo(message);
        
        // Проверяем тип комнаты и запускаем соответствующее действие
        if (roomType === 'battle') {
            this.startBattle(playerPos);
        } else if (roomType === 'boss') {
            this.startBossBattle(playerPos);
        } else if (roomType === 'event') {
            this.startEvent(playerPos);
        } else if (roomType === 'shop') {
            this.startShop(playerPos);
        } else if (roomType === 'chest') {
            this.startChest(playerPos);
        }
    }

    startBattle(roomPos) {
        // Проверяем, не запускается ли уже битва
        if (this.isBattleStarting) return;
        this.isBattleStarting = true;
        
        // Определяем уровень сложности на основе расстояния от стартовой позиции
        const startPos = this.mapGenerator ? this.mapGenerator.playerStartPos : {x: 2, y: 4};
        const distance = Math.abs(roomPos.x - startPos.x) + Math.abs(roomPos.y - startPos.y);
        const battleLevel = Math.min(5, Math.max(1, Math.floor(distance / 2) + 1));
        
        // Сохраняем текущее состояние игры
        const gameState = this.saveGameState();
        
        // Получаем текущий счет игрока
        const currentScore = this.totalScore;
        
        // Запускаем сцену битвы с сохраненным состоянием
        this.scene.start('BattleArena', {
            level: battleLevel,
            roomPosition: roomPos,
            worldPosition: this.player.getPosition(),
            gameState: gameState,
            initialScore: currentScore,
            playerStats: this.player.getSnakeStats() // Передаем характеристики змеи
        });
    }

    startBossBattle(roomPos) {
        // Проверяем, не запускается ли уже битва
        if (this.isBattleStarting) return;
        this.isBattleStarting = true;
        
        // Переключаем на музыку босса
        this.playBossMusic();
        
        // Определяем уровень босса на основе общего прогресса
        const startPos = this.mapGenerator ? this.mapGenerator.playerStartPos : {x: 2, y: 4};
        const distance = Math.abs(roomPos.x - startPos.x) + Math.abs(roomPos.y - startPos.y);
        const bossLevel = Math.min(3, Math.max(1, Math.floor(distance / 3) + 1));
        
        // Сохраняем текущее состояние игры
        const gameState = this.saveGameState();
        
        // Получаем текущий счет игрока
        const currentScore = this.totalScore;
        
        console.log(`🐉 Запуск босс-битвы уровня ${bossLevel}`);
        
        // Запускаем сцену босс-битвы
        this.scene.start('BossScene', {
            level: bossLevel,
            roomPosition: roomPos,
            worldPosition: this.player.getPosition(),
            gameState: gameState,
            initialScore: currentScore,
            playerStats: this.player.getSnakeStats()
        });
    }

    processBattleResults(results) {
        const { victory, score, level, isBoss } = results;
        
        // Возвращаем ambient музыку после любого боя (не только при победе)
        this.playAmbientMusic();
        
        if (victory) {
            // Обновляем общий счет только при победе
            this.totalScore = score;
            
            // Показываем специальное сообщение для босс-битв
            if (isBoss) {
                // Превращаем босс-комнату в сундук с сокровищами
                const currentPos = this.player.getPosition();
                if (this.map[currentPos.y][currentPos.x] === 'boss') {
                    this.map[currentPos.y][currentPos.x] = 'chest';
                    this.mapRenderer.updateRoomDisplay(currentPos.x, currentPos.y, this.map);
                }
                this.scene.start('VictoryScene', {
                    finalScore: this.score,
                    soundEnabled: !this.sound.mute
                });
                
                // Проверяем, все ли боссы побеждены
                if (this.checkGameVictory()) {
                    this.showGameVictoryMessage(score);
                } else {
                    this.uiRenderer.updateRoomInfo(`👑 ЭПИЧЕСКАЯ ПОБЕДА! Босс уровня ${level} повержен! Счет: ${score}`);
                }
            } else {
                this.uiRenderer.updateRoomInfo(`🎉 ПОБЕДА! Счет: ${score}, Уровень: ${level}`);
                
                // Превращаем комнату битвы в пустую
                const currentPos = this.player.getPosition();
                if (this.map[currentPos.y][currentPos.x] === 'battle') {
                    this.map[currentPos.y][currentPos.x] = 'empty';
                    this.mapRenderer.updateRoomDisplay(currentPos.x, currentPos.y, this.map);
                }
            }
        } else {
            // При поражении счет остается прежним
            if (isBoss) {
                this.uiRenderer.updateRoomInfo(`💀 Поражение от босса. Попробуйте еще раз!`);
            } else {
                this.uiRenderer.updateRoomInfo(`💀 Поражение в битве. Попробуйте еще раз!`);
            }
        }
        
        // Временное сообщение исчезает через 5 секунд (кроме случая победы в игре)
        if (!this.gameVictoryShown) {
            this.time.delayedCall(5000, () => {
                const currentPos = this.player.getPosition();
                const roomType = this.map[currentPos.y][currentPos.x];
                const normalMessage = RoomSystem.getRoomMessage(roomType);
                this.uiRenderer.updateRoomInfo(normalMessage);
            });
        }
    }

    // Проверить, все ли боссы побеждены (победа в игре)
    checkGameVictory() {
        // Проверяем, остались ли на карте боссы
        for (let y = 0; y < this.mapSize; y++) {
            for (let x = 0; x < this.mapSize; x++) {
                if (this.map[y][x] === 'boss') {
                    return false; // Еще есть боссы
                }
            }
        }
        return true; // Все боссы побеждены
    }

    // Показать сообщение о победе в игре
    showGameVictoryMessage(finalScore) {
        this.gameVictoryShown = true;
        
        // Запускаем сцену победы с красивым экраном
        this.scene.start('VictoryScene', {
            finalScore: finalScore,
            soundEnabled: !this.sound.mute
        });
    }

    // Запустить событие в EVENT комнате
    startEvent(roomPos) {
        // Проверяем, не активно ли уже событие
        if (this.eventSystem.isActive()) return;
        
        // Запускаем случайное событие
        const eventData = this.eventSystem.startEvent();
        if (!eventData) return;
        
        // Показываем UI события
        this.eventUI.showEvent(eventData, (choiceIndex) => {
            // Обрабатываем выбор игрока
            const result = this.eventSystem.processChoice(choiceIndex);
            if (result) {
                // Показываем результат события
                const effectsText = this.getEffectsDescription(result.effects);
                this.uiRenderer.updateRoomInfo(`✨ ${result.choice.text}\n${effectsText}`);
                
                // Обновляем UI с информацией о характеристиках
                this.updatePlayerStatsDisplay();
                
                // Превращаем EVENT комнату в пустую после использования
                this.map[roomPos.y][roomPos.x] = 'empty';
                this.mapRenderer.updateRoomDisplay(roomPos.x, roomPos.y, this.map);
                
                // Возвращаем нормальное сообщение через 5 секунд
                this.time.delayedCall(5000, () => {
                    const newRoomType = this.map[roomPos.y][roomPos.x];
                    const normalMessage = RoomSystem.getRoomMessage(newRoomType);
                    this.uiRenderer.updateRoomInfo(normalMessage);
                });
            }
        });
    }

    // Запустить магазин в SHOP комнате
    startShop(roomPos) {
        // Проверяем, не открыт ли уже магазин
        if (this.shop.isOpen) return;
        
        // Открываем магазин
        this.shop.openShop(this.totalScore, this.player.getArtifacts(), (result) => {
            if (result.purchased) {
                // Обновляем счет игрока после покупки
                this.totalScore = result.newScore;
                
                // Показываем сообщение о покупке
                this.uiRenderer.updateRoomInfo(`🏪 Куплен артефакт: ${result.artifact.name}! Новый счет: ${this.totalScore}`);
                
                // Обновляем отображение характеристик
                this.updatePlayerStatsDisplay();
                
                // Возвращаем нормальное сообщение магазина через 3 секунды
                this.time.delayedCall(3000, () => {
                    const normalMessage = RoomSystem.getRoomMessage('shop');
                    this.uiRenderer.updateRoomInfo(normalMessage);
                });
            }
        });
    }

    // Запустить сундук в CHEST комнате
    startChest(roomPos) {
        // Проверяем, не открыт ли уже сундук
        if (this.chestSystem.isOpen) return;
        
        // Открываем сундук
        this.chestSystem.openChest(this.player.getArtifacts(), (reward) => {
            if (reward.type === 'artifact') {
                // Игрок получил артефакт
                this.player.getArtifacts().buyArtifact(reward.artifact.id);
                
                // Показываем сообщение о получении артефакта
                this.uiRenderer.updateRoomInfo(`📦 Найден артефакт: ${reward.artifact.name}!`);
                
                // Обновляем отображение характеристик
                this.updatePlayerStatsDisplay();
            } else if (reward.type === 'points') {
                // Игрок получил очки
                this.totalScore += reward.value;
                
                // Показываем сообщение о получении очков
                this.uiRenderer.updateRoomInfo(`📦 Найдено ${reward.value} очков! Всего: ${this.totalScore}`);
                
                // Обновляем отображение характеристик
                this.updatePlayerStatsDisplay();
            }
            
            // Превращаем сундук в пустую комнату после использования
            this.map[roomPos.y][roomPos.x] = 'empty';
            this.mapRenderer.updateRoomDisplay(roomPos.x, roomPos.y, this.map);
            
            // Возвращаем нормальное сообщение пустой комнаты через 3 секунды
            this.time.delayedCall(3000, () => {
                const normalMessage = RoomSystem.getRoomMessage('empty');
                this.uiRenderer.updateRoomInfo(normalMessage);
            });
        });
    }
    
    // Получить описание эффектов для показа игроку
    getEffectsDescription(effects) {
        const descriptions = [];
        
        effects.forEach(effect => {
            switch(effect.type) {
                case 'snakeSize':
                    descriptions.push(`Размер змеи ${effect.value > 0 ? '+' : ''}${effect.value}`);
                    break;
                case 'snakeSpeed':
                    descriptions.push(`Скорость змеи ${effect.value > 0 ? '+' : ''}${effect.value.toFixed(2)}`);
                    break;
                case 'snakeShield':
                    descriptions.push(`Щитов ${effect.value > 0 ? '+' : ''}${effect.value}`);
                    break;
                case 'score':
                    descriptions.push(`Очки ${effect.value > 0 ? '+' : ''}${effect.value}`);
                    break;
                case 'revealRooms':
                    descriptions.push(`Открыто комнат: ${effect.value}`);
                    break;
            }
        });
        
        return descriptions.join(', ');
    }
    
    // Обновить отображение характеристик игрока
    updatePlayerStatsDisplay() {
        console.log('📊 Обновляем отображение характеристик игрока');
        
        try {
            // Проверяем, что player существует
            if (!this.player) {
                console.warn('⚠️ Player не найден, пропускаем обновление статистики');
                return;
            }
            
            const stats = this.player.getSnakeStats();
            console.log('📊 Получены характеристики игрока:', stats);
            
            // Проверяем, что stats не null
            if (!stats) {
                console.warn('⚠️ Характеристики игрока не найдены');
                return;
            }
            
            // Безопасное создание текста с проверками
            const size = stats.size || 3;
            const speed = stats.speed || 1.0;
            const shield = stats.shield || 0;
            const score = this.totalScore || 0;
            
            // Добавляем информацию об активных артефактах
            const artifacts = this.player.getArtifacts();
            const artifactsDesc = artifacts.getActiveEffectsDescription();
            
            let statsText = `🐍 Размер: ${size} | ⚡ Скорость: ${speed.toFixed(1)} | 🛡️ Щитов: ${shield} | 💰 Очки: ${score}`;
            if (artifactsDesc) {
                statsText += `\n✨ Артефакты: ${artifactsDesc}`;
            }
            console.log('📊 Сформирован текст статистики:', statsText);
            
            // Создаем или обновляем отображение статистики
            if (!this.statsText) {
                console.log('📊 Создаем новый элемент статистики');
                try {
                    this.statsText = this.add.text(10, this.scale.height - 30, statsText, {
                        fontSize: '14px',
                        fill: '#ffff88',
                        backgroundColor: '#000000',
                        padding: { x: 5, y: 2 }
                    });
                    console.log('✅ Элемент статистики создан');
                } catch (textError) {
                    console.error('❌ Ошибка при создании текста:', textError);
                    return;
                }
            } else {
                console.log('📊 Обновляем существующий элемент статистики');
                try {
                    // Проверяем, что элемент еще существует
                    if (this.statsText && this.statsText.setText) {
                        this.statsText.setText(statsText);
                        console.log('✅ Элемент статистики обновлен');
                    } else {
                        console.warn('⚠️ Элемент статистики поврежден, пересоздаем');
                        this.statsText = null;
                        this.updatePlayerStatsDisplay(); // Рекурсивный вызов для пересоздания
                        return;
                    }
                } catch (updateError) {
                    console.error('❌ Ошибка при обновлении текста:', updateError);
                    this.statsText = null; // Сброс для пересоздания при следующем вызове
                    return;
                }
            }
            
            console.log('✅ Отображение характеристик обновлено успешно');
            
        } catch (error) {
            console.error('❌ Ошибка при обновлении отображения характеристик:', error);
            console.error('Stack trace:', error.stack);
        }
    }

    // Геттеры для доступа из других модулей
    getMap() {
        return this.map;
    }

    updateUIForCurrentRoom() {
        // Обновляем UI для текущей позиции игрока без запуска боя
        const playerPos = this.player.getPosition();
        const roomType = this.map[playerPos.y][playerPos.x];
        const message = RoomSystem.getRoomMessage(roomType);
        this.uiRenderer.updateRoomInfo(message);
        
        // Обновляем отображение соседних комнат (переходы)
        this.mapRenderer.revealAdjacentRooms(playerPos, this.map, this.connectionManager);
    }

    getConnectionManager() {
        return this.connectionManager;
    }

    // Настройка отладочных команд для консоли
    setupDebugCommands() {
        // Делаем функции доступными глобально для использования в консоли
        window.addPoints = (amount) => {
            if (typeof amount !== 'number' || amount <= 0) {
                console.log('❌ Использование: addPoints(количество) - где количество > 0');
                return;
            }
            
            this.totalScore += amount;
            this.updatePlayerStatsDisplay();
            console.log(`✅ Добавлено ${amount} очков. Всего очков: ${this.totalScore}`);
        };

        window.setPoints = (amount) => {
            if (typeof amount !== 'number' || amount < 0) {
                console.log('❌ Использование: setPoints(количество) - где количество >= 0');
                return;
            }
            
            this.totalScore = amount;
            this.updatePlayerStatsDisplay();
            console.log(`✅ Установлено ${amount} очков`);
        };

        window.getPoints = () => {
            console.log(`💰 Текущие очки: ${this.totalScore}`);
            return this.totalScore;
        };

        window.showArtifacts = () => {
            const artifacts = this.player.getArtifacts();
            const owned = artifacts.getOwnedArtifactObjects();
            
            if (owned.length === 0) {
                console.log('📦 У вас нет артефактов');
            } else {
                console.log('📦 Ваши артефакты:');
                owned.forEach(artifact => {
                    console.log(`- ${artifact.icon} ${artifact.name}: ${artifact.description}`);
                });
                
                const effects = artifacts.getActiveEffectsDescription();
                if (effects) {
                    console.log(`✨ Активные эффекты: ${effects}`);
                }
            }
        };

        window.addArtifact = (artifactId) => {
            const validIds = ['horn_of_plenty', 'gourmet_menu', 'double_portion'];
            if (!validIds.includes(artifactId)) {
                console.log(`❌ Неверный ID артефакта. Доступные: ${validIds.join(', ')}`);
                return;
            }

            const artifacts = this.player.getArtifacts();
            if (artifacts.hasArtifact(artifactId)) {
                console.log('❌ У вас уже есть этот артефакт');
                return;
            }

            artifacts.buyArtifact(artifactId);
            const artifact = artifacts.artifactManager.getArtifact(artifactId);
            console.log(`✅ Добавлен артефакт: ${artifact.icon} ${artifact.name}`);
            this.updatePlayerStatsDisplay();
        };

        window.winGame = (finalScore) => {
            const score = finalScore || this.totalScore;
            console.log(`🏆 Имитация победы в игре с финальным счетом: ${score}`);
            this.showGameVictoryMessage(score);
        };

        window.startBossBattle = (level) => {
            if (typeof level !== 'number' || level < 1 || level > 3) {
                console.log('❌ Использование: startBossBattle(уровень) - где уровень от 1 до 3');
                return;
            }

            // Проверяем, не запускается ли уже битва
            if (this.isBattleStarting) {
                console.log('❌ Битва уже запускается');
                return;
            }

            this.isBattleStarting = true;

            // Переключаем на музыку босса
            this.playBossMusic();

            // Сохраняем текущее состояние игры
            const gameState = this.saveGameState();

            // Получаем текущий счет игрока
            const currentScore = this.totalScore;

            console.log(`🐉 Запуск консольной босс-битвы уровня ${level}`);

            // Запускаем сцену босс-битвы
            this.scene.start('BossScene', {
                level: level,
                roomPosition: this.player.getPosition(), // Используем текущую позицию игрока
                worldPosition: this.player.getPosition(),
                gameState: gameState,
                initialScore: currentScore,
                playerStats: this.player.getSnakeStats()
            });
        };

        // Показываем доступные команды
        console.log(`
🎮 Доступные отладочные команды:
• addPoints(количество) - добавить очки
• setPoints(количество) - установить точное количество очков  
• getPoints() - показать текущие очки
• showArtifacts() - показать купленные артефакты
• addArtifact('horn_of_plenty') - добавить Рог изобилия
• addArtifact('gourmet_menu') - добавить Меню гурмана
• addArtifact('double_portion') - добавить Двойную порцию
• winGame(счет) - имитировать победу в игре (опционально указать финальный счет)
• startBossBattle(уровень) - запустить босс-битву (уровень 1-3)

Пример: addPoints(5000), winGame(10000), startBossBattle(2)
        `);
    }

    destroy() {
        // Очищаем глобальные отладочные функции
        if (typeof window !== 'undefined') {
            delete window.addPoints;
            delete window.setPoints;
            delete window.getPoints;
            delete window.showArtifacts;
            delete window.addArtifact;
            delete window.winGame;
            delete window.startBossBattle;
        }

        if (this.player) {
            this.player.destroy();
        }
        if (this.mapRenderer) {
            this.mapRenderer.destroy();
        }
        if (this.uiRenderer) {
            this.uiRenderer.destroy();
        }
        if (this.eventUI) {
            this.eventUI.destroy();
        }
        if (this.statsText) {
            this.statsText.destroy();
        }
        if (this.shop) {
            this.shop.destroy();
        }
        if (this.chestSystem) {
            this.chestSystem.destroy();
        }
    }
}

// Конфигурация игры
export const gameConfig = {
    type: Phaser.AUTO,
    width: 1000,  // Увеличенная ширина
    height: 800,  // Увеличенная высота
    parent: 'game-container',
    backgroundColor: '#1a1a2e',
    scene: [MainMenu, StoryScene, WorldMap, BattleArena, BossScene, VictoryScene]
};

// Функция для запуска игры
export function startGame() {
    return new Phaser.Game(gameConfig);
}
