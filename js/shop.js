import { ArtifactManager } from './artifacts.js';

// Класс для управления магазином артефактов
export class Shop {
    constructor(scene) {
        this.scene = scene;
        this.artifactManager = new ArtifactManager();
        this.isOpen = false;
        this.shopElements = [];
        this.onClose = null;
    }

    openShop(playerScore, playerArtifacts, onCloseCallback = null) {
        if (this.isOpen) return;
        
        this.isOpen = true;
        this.onClose = onCloseCallback;
        this.playerScore = playerScore;
        this.playerArtifacts = playerArtifacts;
        
        this.createShopUI();
    }

    createShopUI() {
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
        this.shopElements.push(overlay);

        // Основное окно магазина
        const shopWidth = 600;
        const shopHeight = 500;
        const shopWindow = this.scene.add.rectangle(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2,
            shopWidth,
            shopHeight,
            0x2a2a2a
        );
        shopWindow.setStrokeStyle(4, 0x444444);
        this.shopElements.push(shopWindow);

        // Заголовок магазина
        const title = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 - shopHeight / 2 + 40,
            '🏪 Магазин Артефактов',
            {
                fontSize: '28px',
                fill: '#ffffff',
                fontWeight: 'bold'
            }
        );
        title.setOrigin(0.5);
        this.shopElements.push(title);

        // Отображение текущих очков
        const scoreText = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 - shopHeight / 2 + 80,
            `💰 Ваши очки: ${this.playerScore}`,
            {
                fontSize: '18px',
                fill: '#ffff88'
            }
        );
        scoreText.setOrigin(0.5);
        this.shopElements.push(scoreText);

        // Получаем доступные артефакты
        const ownedArtifacts = this.playerArtifacts.getOwnedArtifacts();
        const availableArtifacts = this.artifactManager.getAvailableArtifacts(ownedArtifacts);

        if (availableArtifacts.length === 0) {
            // Если все артефакты куплены
            const noItemsText = this.scene.add.text(
                this.scene.scale.width / 2,
                this.scene.scale.height / 2,
                'Все артефакты уже куплены!',
                {
                    fontSize: '20px',
                    fill: '#888888'
                }
            );
            noItemsText.setOrigin(0.5);
            this.shopElements.push(noItemsText);
        } else {
            // Создаем карточки артефактов
            this.createArtifactCards(availableArtifacts, shopWidth);
        }

        // Показываем уже купленные артефакты
        if (ownedArtifacts.length > 0) {
            this.showOwnedArtifacts(ownedArtifacts, shopWidth, shopHeight);
        }

        // Кнопка закрытия
        this.createCloseButton(shopWidth, shopHeight);
    }

    createArtifactCards(availableArtifacts, shopWidth) {
        const startY = this.scene.scale.height / 2 - 80;
        const cardHeight = 100;
        const cardSpacing = 20;

        availableArtifacts.forEach((artifact, index) => {
            const cardY = startY + index * (cardHeight + cardSpacing);
            
            // Фон карточки
            const cardBg = this.scene.add.rectangle(
                this.scene.scale.width / 2,
                cardY,
                shopWidth - 60,
                cardHeight,
                this.playerScore >= artifact.price ? 0x1a4a1a : 0x4a1a1a
            );
            cardBg.setStrokeStyle(2, this.playerScore >= artifact.price ? 0x44aa44 : 0xaa4444);
            this.shopElements.push(cardBg);

            // Иконка артефакта
            const icon = this.scene.add.text(
                this.scene.scale.width / 2 - shopWidth / 2 + 60,
                cardY,
                artifact.icon,
                {
                    fontSize: '32px'
                }
            );
            icon.setOrigin(0.5);
            this.shopElements.push(icon);

            // Название артефакта
            const nameText = this.scene.add.text(
                this.scene.scale.width / 2 - shopWidth / 2 + 120,
                cardY - 20,
                artifact.name,
                {
                    fontSize: '18px',
                    fill: '#ffffff',
                    fontWeight: 'bold'
                }
            );
            nameText.setOrigin(0, 0.5);
            this.shopElements.push(nameText);

            // Описание артефакта
            const descText = this.scene.add.text(
                this.scene.scale.width / 2 - shopWidth / 2 + 120,
                cardY + 5,
                artifact.description,
                {
                    fontSize: '14px',
                    fill: '#cccccc',
                    wordWrap: { width: shopWidth - 220 }
                }
            );
            descText.setOrigin(0, 0.5);
            this.shopElements.push(descText);

            // Цена
            const priceText = this.scene.add.text(
                this.scene.scale.width / 2 + shopWidth / 2 - 80,
                cardY - 15,
                `${artifact.price} 💰`,
                {
                    fontSize: '16px',
                    fill: this.playerScore >= artifact.price ? '#44ff44' : '#ff4444',
                    fontWeight: 'bold'
                }
            );
            priceText.setOrigin(0.5);
            this.shopElements.push(priceText);

            // Кнопка покупки
            const buyButton = this.scene.add.rectangle(
                this.scene.scale.width / 2 + shopWidth / 2 - 80,
                cardY + 15,
                120,
                30,
                this.playerScore >= artifact.price ? 0x44aa44 : 0x666666
            );
            buyButton.setStrokeStyle(2, this.playerScore >= artifact.price ? 0x66cc66 : 0x888888);
            
            const buyText = this.scene.add.text(
                this.scene.scale.width / 2 + shopWidth / 2 - 80,
                cardY + 15,
                this.playerScore >= artifact.price ? 'КУПИТЬ' : 'НЕ ХВАТАЕТ',
                {
                    fontSize: '12px',
                    fill: '#ffffff',
                    fontWeight: 'bold'
                }
            );
            buyText.setOrigin(0.5);

            this.shopElements.push(buyButton);
            this.shopElements.push(buyText);

            // Делаем кнопку интерактивной если хватает денег
            if (this.playerScore >= artifact.price) {
                buyButton.setInteractive({ useHandCursor: true });
                buyButton.on('pointerdown', () => {
                    this.buyArtifact(artifact);
                });

                // Эффекты наведения
                buyButton.on('pointerover', () => {
                    buyButton.setFillStyle(0x66cc66);
                });
                buyButton.on('pointerout', () => {
                    buyButton.setFillStyle(0x44aa44);
                });
            }
        });
    }

    showOwnedArtifacts(ownedArtifacts, shopWidth, shopHeight) {
        const ownedTitle = this.scene.add.text(
            this.scene.scale.width / 2 - shopWidth / 2 + 30,
            this.scene.scale.height / 2 + shopHeight / 2 - 100,
            'Купленные артефакты:',
            {
                fontSize: '16px',
                fill: '#ffff88',
                fontWeight: 'bold'
            }
        );
        this.shopElements.push(ownedTitle);

        let ownedText = '';
        for (const artifactId of ownedArtifacts) {
            const artifact = this.artifactManager.getArtifact(artifactId);
            if (artifact) {
                ownedText += `${artifact.icon} ${artifact.name}  `;
            }
        }

        const ownedList = this.scene.add.text(
            this.scene.scale.width / 2 - shopWidth / 2 + 30,
            this.scene.scale.height / 2 + shopHeight / 2 - 75,
            ownedText,
            {
                fontSize: '14px',
                fill: '#88ff88',
                wordWrap: { width: shopWidth - 60 }
            }
        );
        this.shopElements.push(ownedList);

        // Показываем активные эффекты
        const effectsDesc = this.playerArtifacts.getActiveEffectsDescription();
        if (effectsDesc) {
            const effectsText = this.scene.add.text(
                this.scene.scale.width / 2 - shopWidth / 2 + 30,
                this.scene.scale.height / 2 + shopHeight / 2 - 45,
                `Активные эффекты: ${effectsDesc}`,
                {
                    fontSize: '12px',
                    fill: '#aaaaff',
                    wordWrap: { width: shopWidth - 60 }
                }
            );
            this.shopElements.push(effectsText);
        }
    }

    createCloseButton(shopWidth, shopHeight) {
        const closeButton = this.scene.add.rectangle(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 + shopHeight / 2 - 30,
            120,
            40,
            0x666666
        );
        closeButton.setStrokeStyle(2, 0x888888);
        closeButton.setInteractive({ useHandCursor: true });

        const closeText = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 + shopHeight / 2 - 30,
            'ЗАКРЫТЬ',
            {
                fontSize: '16px',
                fill: '#ffffff',
                fontWeight: 'bold'
            }
        );
        closeText.setOrigin(0.5);

        this.shopElements.push(closeButton);
        this.shopElements.push(closeText);

        closeButton.on('pointerdown', () => {
            this.closeShop();
        });

        // Эффекты наведения
        closeButton.on('pointerover', () => {
            closeButton.setFillStyle(0x888888);
        });
        closeButton.on('pointerout', () => {
            closeButton.setFillStyle(0x666666);
        });
    }

    buyArtifact(artifact) {
        if (this.playerScore < artifact.price) {
            return false;
        }

        if (this.playerArtifacts.hasArtifact(artifact.id)) {
            return false;
        }

        // Покупаем артефакт
        this.playerArtifacts.buyArtifact(artifact.id);
        this.playerScore -= artifact.price;

        // Показываем эффект покупки
        this.showPurchaseEffect(artifact);

        // Перерисовываем магазин
        this.closeShop();
        this.openShop(this.playerScore, this.playerArtifacts, this.onClose);

        // Вызываем коллбэк об успешной покупке
        if (this.onClose) {
            this.onClose({
                purchased: true,
                artifact: artifact,
                newScore: this.playerScore
            });
        }

        return true;
    }

    showPurchaseEffect(artifact) {
        // Создаем эффект успешной покупки
        const effectText = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2,
            `✨ Куплен: ${artifact.name} ✨`,
            {
                fontSize: '24px',
                fill: '#ffff00',
                fontWeight: 'bold',
                stroke: '#000000',
                strokeThickness: 4
            }
        );
        effectText.setOrigin(0.5);
        effectText.setDepth(1000);

        // Анимация появления и исчезновения
        this.scene.tweens.add({
            targets: effectText,
            scaleX: 1.2,
            scaleY: 1.2,
            alpha: 0,
            y: effectText.y - 50,
            duration: 2000,
            ease: 'Power2',
            onComplete: () => {
                effectText.destroy();
            }
        });
    }

    closeShop() {
        if (!this.isOpen) return;

        this.isOpen = false;
        
        // Удаляем все элементы магазина
        this.shopElements.forEach(element => {
            if (element && element.destroy) {
                element.destroy();
            }
        });
        this.shopElements = [];

        // Вызываем коллбэк закрытия если он не вызывался при покупке
        if (this.onClose) {
            const callback = this.onClose;
            this.onClose = null; // Сбрасываем чтобы избежать повторного вызова
            callback({ purchased: false });
        }
    }

    destroy() {
        this.closeShop();
    }
}
