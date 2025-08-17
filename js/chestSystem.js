// Система сундуков с наградами
export class ChestSystem {
    constructor(scene) {
        this.scene = scene;
        this.isOpen = false;
        this.chestElements = [];
    }

    // Открыть сундук и показать награду
    openChest(playerArtifacts, onCloseCallback = null) {
        if (this.isOpen) return;
        
        this.isOpen = true;
        
        // Определяем награду
        const reward = this.generateReward(playerArtifacts);
        
        // Показываем модальное окно с наградой
        this.showRewardModal(reward, onCloseCallback);
        
        return reward;
    }

    // Генерируем случайную награду
    generateReward(playerArtifacts) {
        // Получаем список доступных артефактов (которых у игрока еще нет)
        const availableArtifacts = playerArtifacts.artifactManager.getAvailableArtifacts(
            playerArtifacts.getOwnedArtifacts()
        );

        // Если есть доступные артефакты, 50% шанс получить артефакт
        if (availableArtifacts.length > 0 && Math.random() < 0.5) {
            // Выбираем случайный артефакт
            const randomArtifact = availableArtifacts[Math.floor(Math.random() * availableArtifacts.length)];
            return {
                type: 'artifact',
                artifact: randomArtifact,
                value: randomArtifact.id
            };
        } else {
            // Иначе даем очки (500-1500)
            const points = 500 + Math.floor(Math.random() * 1001); // 500-1500
            return {
                type: 'points',
                value: points
            };
        }
    }

    // Показать модальное окно с наградой
    showRewardModal(reward, onCloseCallback) {
        // Затемняющий фон
        const overlay = this.scene.add.rectangle(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2,
            this.scene.scale.width,
            this.scene.scale.height,
            0x000000,
            0.8
        );
        overlay.setInteractive();
        this.chestElements.push(overlay);

        // Основное окно награды
        const modalWidth = 500;
        const modalHeight = 300;
        const modalWindow = this.scene.add.rectangle(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2,
            modalWidth,
            modalHeight,
            0x2a2a2a
        );
        modalWindow.setStrokeStyle(4, 0x444444);
        this.chestElements.push(modalWindow);

        // Заголовок
        const title = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 - modalHeight / 2 + 40,
            '📦 Сундук открыт!',
            {
                fontSize: '28px',
                fill: '#ffffff',
                fontWeight: 'bold'
            }
        );
        title.setOrigin(0.5);
        this.chestElements.push(title);

        // Содержимое награды
        let rewardText = '';
        let rewardIcon = '';
        let rewardColor = '#ffffff';

        if (reward.type === 'artifact') {
            rewardIcon = reward.artifact.icon;
            rewardText = `${reward.artifact.name}`;
            rewardColor = '#ffaa00';
            
            // Описание артефакта
            const description = this.scene.add.text(
                this.scene.scale.width / 2,
                this.scene.scale.height / 2 + 20,
                reward.artifact.description,
                {
                    fontSize: '16px',
                    fill: '#cccccc',
                    align: 'center',
                    wordWrap: { width: modalWidth - 60 }
                }
            );
            description.setOrigin(0.5);
            this.chestElements.push(description);
        } else {
            rewardIcon = '💰';
            rewardText = `${reward.value} очков`;
            rewardColor = '#ffff00';
        }

        // Иконка награды
        const icon = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 - 40,
            rewardIcon,
            {
                fontSize: '48px'
            }
        );
        icon.setOrigin(0.5);
        this.chestElements.push(icon);

        // Текст награды
        const rewardLabel = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 - 10,
            rewardText,
            {
                fontSize: '24px',
                fill: rewardColor,
                fontWeight: 'bold',
                align: 'center'
            }
        );
        rewardLabel.setOrigin(0.5);
        this.chestElements.push(rewardLabel);

        // Кнопка закрытия
        this.createCloseButton(modalWidth, modalHeight, reward, onCloseCallback);
    }

    createCloseButton(modalWidth, modalHeight, reward, onCloseCallback) {
        const closeButton = this.scene.add.rectangle(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 + modalHeight / 2 - 40,
            150,
            40,
            0x44aa44
        );
        closeButton.setStrokeStyle(2, 0x66cc66);
        closeButton.setInteractive({ useHandCursor: true });

        const closeText = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 + modalHeight / 2 - 40,
            'ЗАБРАТЬ',
            {
                fontSize: '16px',
                fill: '#ffffff',
                fontWeight: 'bold'
            }
        );
        closeText.setOrigin(0.5);

        this.chestElements.push(closeButton);
        this.chestElements.push(closeText);

        closeButton.on('pointerdown', () => {
            this.closeModal(reward, onCloseCallback);
        });

        // Эффекты наведения
        closeButton.on('pointerover', () => {
            closeButton.setFillStyle(0x66cc66);
        });
        closeButton.on('pointerout', () => {
            closeButton.setFillStyle(0x44aa44);
        });
    }

    closeModal(reward, onCloseCallback) {
        if (!this.isOpen) return;

        this.isOpen = false;
        
        // Удаляем все элементы модального окна
        this.chestElements.forEach(element => {
            if (element && element.destroy) {
                element.destroy();
            }
        });
        this.chestElements = [];

        // Вызываем коллбэк с наградой
        if (onCloseCallback) {
            onCloseCallback(reward);
        }
    }

    destroy() {
        this.closeModal(null, null);
    }
}
