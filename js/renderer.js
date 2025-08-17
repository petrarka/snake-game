import { ROOM_CONFIG } from './roomSystem.js';

export class MapRenderer {
    constructor(scene, mapSize, tileSize) {
        this.scene = scene;
        this.mapSize = mapSize;
        this.tileSize = tileSize;
        this.mapGraphics = null;
        this.connectionGraphics = null;
        this.revealed = [];
        
        this.initializeRevealedArray();
    }

    initializeRevealedArray() {
        this.revealed = [];
        for (let y = 0; y < this.mapSize; y++) {
            this.revealed[y] = [];
            for (let x = 0; x < this.mapSize; x++) {
                this.revealed[y][x] = false;
            }
        }
    }

    createMapDisplay() {
        this.mapGraphics = this.scene.add.group();
        // Правильное центрирование карты с учетом UI
        const offsetX = (this.scene.scale.width - (this.mapSize - 1) * this.tileSize) / 2;
        const offsetY = (this.scene.scale.height - (this.mapSize - 1) * this.tileSize) / 2 + 40;

        // Сначала создаём графику для связей
        this.connectionGraphics = this.scene.add.graphics();
        
        // Создаём комнаты
        for (let y = 0; y < this.mapSize; y++) {
            for (let x = 0; x < this.mapSize; x++) {
                const roomX = offsetX + x * this.tileSize;
                const roomY = offsetY + y * this.tileSize;
                
                // Фон комнаты
                const tile = this.scene.add.rectangle(
                    roomX, roomY,
                    this.tileSize - 15, this.tileSize - 15,
                    0x222222
                );
                tile.setData('x', x);
                tile.setData('y', y);
                
                // Символ комнаты
                const symbol = this.scene.add.text(roomX, roomY, '?', {
                    fontSize: '45px',
                    fill: '#444'
                });
                symbol.setOrigin(0.5);
                symbol.setData('x', x);
                symbol.setData('y', y);
                
                this.mapGraphics.add(tile);
                this.mapGraphics.add(symbol);
            }
        }
    }

    drawConnections(connections) {
        const offsetX = (this.scene.scale.width - (this.mapSize - 1) * this.tileSize) / 2;
        const offsetY = (this.scene.scale.height - (this.mapSize - 1) * this.tileSize) / 2 + 40;
        
        this.connectionGraphics.clear();
        
        // Рисуем все связи
        for (let connection of connections) {
            const [room1, room2] = connection.split('-');
            const [x1, y1] = room1.split(',').map(Number);
            const [x2, y2] = room2.split(',').map(Number);
            
            const startX = offsetX + x1 * this.tileSize;
            const startY = offsetY + y1 * this.tileSize;
            const endX = offsetX + x2 * this.tileSize;
            const endY = offsetY + y2 * this.tileSize;
            
            // Проверяем, открыта ли хотя бы одна из комнат
            if (this.revealed[y1][x1] || this.revealed[y2][x2]) {
                this.connectionGraphics.lineStyle(5, 0x888888, 1);
            } else {
                this.connectionGraphics.lineStyle(3, 0x333333, 0.3);
            }
            
            this.connectionGraphics.beginPath();
            this.connectionGraphics.moveTo(startX, startY);
            this.connectionGraphics.lineTo(endX, endY);
            this.connectionGraphics.strokePath();
        }
    }

    revealAdjacentRooms(playerPos, map, connectionManager) {
        // Открываем текущую комнату
        this.revealed[playerPos.y][playerPos.x] = true;
        this.updateRoomDisplay(playerPos.x, playerPos.y, map);
        
        // Открываем соединённые комнаты
        for (let y = 0; y < this.mapSize; y++) {
            for (let x = 0; x < this.mapSize; x++) {
                if (map[y][x] && connectionManager.hasConnection(playerPos, {x, y})) {
                    this.revealed[y][x] = true;
                    this.updateRoomDisplay(x, y, map);
                }
            }
        }
        
        // Перерисовываем связи
        this.drawConnections(connectionManager.getConnections());
    }

    updateRoomDisplay(x, y, map) {
        const roomType = map[y][x];
        if (!roomType) return;

        const config = ROOM_CONFIG[roomType];

        // Обновляем визуал комнаты
        this.mapGraphics.children.entries.forEach(child => {
            if (child.getData('x') === x && child.getData('y') === y) {
                if (child.type === 'Rectangle') {
                    child.setFillStyle(config.color);
                } else if (child.type === 'Text') {
                    child.setText(config.symbol);
                    child.setColor('#fff');
                }
            }
        });
    }

    isRoomRevealed(x, y) {
        return this.revealed[y] && this.revealed[y][x];
    }

    revealRoom(x, y, map) {
        this.revealed[y][x] = true;
        this.updateRoomDisplay(x, y, map);
    }
    
    getVisibleRooms() {
        // Возвращаем копию массива видимых комнат
        return this.revealed.map(row => [...row]);
    }
    
    restoreVisibleRooms(visibleRooms, map) {
        // Восстанавливаем состояние видимых комнат
        this.revealed = visibleRooms.map(row => [...row]);
        
        // Обновляем отображение всех видимых комнат
        for (let y = 0; y < this.mapSize; y++) {
            for (let x = 0; x < this.mapSize; x++) {
                if (this.revealed[y][x]) {
                    this.updateRoomDisplay(x, y, map);
                }
            }
        }
    }

    destroy() {
        if (this.mapGraphics) {
            this.mapGraphics.destroy();
        }
        if (this.connectionGraphics) {
            this.connectionGraphics.destroy();
        }
    }
}

export class UIRenderer {
    constructor(scene) {
        this.scene = scene;
        this.createUI();
    }

    createUI() {
        // Заголовок игры
        this.titleText = this.scene.add.text(10, 10, 'Змеиная битва', { 
            fontSize: '28px', 
            fill: '#fff',
            fontWeight: 'bold'
        });
        
        // Информация о комнате
        this.roomInfoText = this.scene.add.text(10, 50, '', { 
            fontSize: '18px', 
            fill: '#fff',
            wordWrap: { width: 500 }
        });

        // Инструкции
        this.instructionsText = this.scene.add.text(10, 90, 'Используйте стрелки или WASD для движения', {
            fontSize: '14px',
            fill: '#aaa'
        });
    }

    updateRoomInfo(message) {
        this.roomInfoText.setText(message);
    }

    destroy() {
        if (this.titleText) {
            this.titleText.destroy();
        }
        if (this.roomInfoText) {
            this.roomInfoText.destroy();
        }
        if (this.instructionsText) {
            this.instructionsText.destroy();
        }
    }
}
