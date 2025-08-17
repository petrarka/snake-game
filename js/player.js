import { MathUtils } from './utils.js';
import { PlayerArtifacts } from './artifacts.js';

export class Player {
    constructor(scene, startPos, tileSize) {
        this.scene = scene;
        this.position = { ...startPos };
        this.tileSize = tileSize;
        this.isMoving = false;
        this.inputEnabled = true; // Для блокировки ввода во время событий
        
        // Характеристики змеи
        this.snakeStats = {
            size: 3,        // Размер змеи (влияет на размер в битвах)
            speed: 1.0,     // Скорость змеи (влияет на скорость в битвах)
            shield: 0       // Количество щитов (защита в битвах)
        };
        
        // Система артефактов
        this.artifacts = new PlayerArtifacts();
        
        this.createPlayerSprites();
        this.setupControls();
    }

    createPlayerSprites() {
        const offsetX = (this.scene.scale.width - (this.scene.mapSize - 1) * this.tileSize) / 2;
        const offsetY = (this.scene.scale.height - (this.scene.mapSize - 1) * this.tileSize) / 2 + 40;
        
        this.sprite = this.scene.add.circle(
            offsetX + this.position.x * this.tileSize,
            offsetY + this.position.y * this.tileSize,
            25,
            0x00ff00
        );
        
        // Змейка-игрок
        this.icon = this.scene.add.text(
            this.sprite.x,
            this.sprite.y,
            '🐍',
            { fontSize: '32px' }
        );
        this.icon.setOrigin(0.5);
    }

    setupControls() {
        this.cursors = this.scene.input.keyboard.createCursorKeys();
        this.wasd = this.scene.input.keyboard.addKeys('W,A,S,D');
    }

    update() {
        if (this.isMoving || !this.inputEnabled) return;

        let dx = 0, dy = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown) dx = -1;
        else if (this.cursors.right.isDown || this.wasd.D.isDown) dx = 1;
        else if (this.cursors.up.isDown || this.wasd.W.isDown) dy = -1;
        else if (this.cursors.down.isDown || this.wasd.S.isDown) dy = 1;

        if (dx !== 0 || dy !== 0) {
            this.tryMove(dx, dy);
        }
    }

    tryMove(dx, dy) {
        const newX = this.position.x + dx;
        const newY = this.position.y + dy;

        // Проверка границ, наличия комнаты и связи
        if (this.isValidMove(newX, newY)) {
            this.moveToPosition(newX, newY);
        }
    }

    isValidMove(newX, newY) {
        return newX >= 0 && newX < this.scene.mapSize && 
               newY >= 0 && newY < this.scene.mapSize &&
               this.scene.map[newY][newX] &&
               this.scene.connectionManager.hasConnection(
                   this.position, 
                   {x: newX, y: newY}
               );
    }

    moveToPosition(newX, newY) {
        this.isMoving = true;
        this.position.x = newX;
        this.position.y = newY;

        const offsetX = (this.scene.scale.width - (this.scene.mapSize - 1) * this.tileSize) / 2;
        const offsetY = (this.scene.scale.height - (this.scene.mapSize - 1) * this.tileSize) / 2 + 40;
        const targetX = offsetX + newX * this.tileSize;
        const targetY = offsetY + newY * this.tileSize;

        // Анимация движения
        this.scene.tweens.add({
            targets: [this.sprite, this.icon],
            x: targetX,
            y: targetY,
            duration: 200,
            onComplete: () => {
                this.isMoving = false;
                this.onMoveComplete();
            }
        });
    }

    onMoveComplete() {
        // Вызываем коллбэки для обновления игрового состояния
        if (this.scene.onPlayerMove) {
            this.scene.onPlayerMove(this.position);
        }
    }

    getPosition() {
        return { ...this.position };
    }

    setPosition(x, y) {
        this.position.x = x;
        this.position.y = y;
        
        const offsetX = (this.scene.scale.width - (this.scene.mapSize - 1) * this.tileSize) / 2;
        const offsetY = (this.scene.scale.height - (this.scene.mapSize - 1) * this.tileSize) / 2 + 40;
        
        this.sprite.setPosition(
            offsetX + x * this.tileSize,
            offsetY + y * this.tileSize
        );
        
        this.icon.setPosition(
            offsetX + x * this.tileSize,
            offsetY + y * this.tileSize
        );
    }

    // Методы для модификации характеристик змеи
    modifySnakeSize(value) {
        this.snakeStats.size = Math.max(1, this.snakeStats.size + value);
        this.updateVisualSize();
        console.log(`Размер змеи: ${this.snakeStats.size}`);
    }

    modifySnakeSpeed(value) {
        this.snakeStats.speed = Math.max(0.1, Math.min(3.0, this.snakeStats.speed + value));
        console.log(`Скорость змеи: ${this.snakeStats.speed.toFixed(2)}`);
    }

    modifySnakeShield(value) {
        this.snakeStats.shield = Math.max(0, this.snakeStats.shield + value);
        console.log(`Щитов у змеи: ${this.snakeStats.shield}`);
    }

    // Обновить визуальный размер змеи
    updateVisualSize() {
        console.log('🎨 Обновляем визуальный размер змеи. Текущий размер:', this.snakeStats.size);
        
        const baseSize = 25;
        const newSize = baseSize + (this.snakeStats.size - 3) * 3; // Базовый размер + бонус
        
        console.log(`🎨 Рассчитанный новый размер: ${newSize} (базовый: ${baseSize})`);
        
        try {
            if (this.sprite) {
                const finalRadius = Math.max(15, Math.min(45, newSize));
                console.log(`🎨 Устанавливаем радиус спрайта: ${finalRadius}`);
                this.sprite.setRadius(finalRadius);
                console.log('✅ Радиус спрайта установлен успешно');
            } else {
                console.warn('⚠️ Спрайт змеи не найден');
            }
            
            // Обновляем размер иконки
            if (this.icon) {
                const baseFontSize = 32;
                const newFontSize = baseFontSize + (this.snakeStats.size - 3) * 2;
                const finalFontSize = Math.max(24, Math.min(48, newFontSize));
                console.log(`🎨 Устанавливаем размер шрифта иконки: ${finalFontSize}px`);
                this.icon.setFontSize(finalFontSize + 'px');
                console.log('✅ Размер шрифта иконки установлен успешно');
            } else {
                console.warn('⚠️ Иконка змеи не найдена');
            }
            
            console.log('✅ Визуальное обновление завершено успешно');
            
        } catch (error) {
            console.error('❌ Ошибка при обновлении визуального размера:', error);
        }
    }

    // Получить характеристики змеи
    getSnakeStats() {
        return { ...this.snakeStats };
    }

    // Установить характеристики змеи (для загрузки сохранения)
    setSnakeStats(stats) {
        this.snakeStats = { ...stats };
        this.updateVisualSize();
    }

    // Получить данные для сохранения
    getSaveData() {
        return {
            position: this.getPosition(),
            snakeStats: this.getSnakeStats(),
            artifacts: this.artifacts.getSaveData()
        };
    }

    // Загрузить данные из сохранения
    loadSaveData(saveData) {
        if (saveData.position) {
            this.setPosition(saveData.position.x, saveData.position.y);
        }
        if (saveData.snakeStats) {
            this.setSnakeStats(saveData.snakeStats);
        }
        if (saveData.artifacts) {
            this.artifacts.loadSaveData(saveData.artifacts);
        }
    }

    // Получить систему артефактов
    getArtifacts() {
        return this.artifacts;
    }

    destroy() {
        if (this.sprite) {
            this.sprite.destroy();
        }
        if (this.icon) {
            this.icon.destroy();
        }
    }
}
