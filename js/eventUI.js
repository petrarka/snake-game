export class EventUI {
    constructor(scene) {
        this.scene = scene;
        this.isVisible = false;
        this.modalContainer = null;
        this.currentEventData = null;
        this.choiceCallback = null;
        
        this.createUI();
    }

    createUI() {
        // Создаем контейнер для модального окна
        this.modalContainer = this.scene.add.container(0, 0);
        this.modalContainer.setDepth(1000); // Поверх всего
        this.modalContainer.setVisible(false);

        // Темный фон (overlay)
        this.overlay = this.scene.add.rectangle(
            this.scene.scale.width / 2, 
            this.scene.scale.height / 2,
            this.scene.scale.width, 
            this.scene.scale.height,
            0x000000, 
            0.8
        );
        this.overlay.setInteractive();
        this.modalContainer.add(this.overlay);

        // Основное окно события
        const modalWidth = 600;
        const modalHeight = 400;
        this.modalBackground = this.scene.add.rectangle(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2,
            modalWidth,
            modalHeight,
            0x2a2a3e
        );
        this.modalBackground.setStrokeStyle(3, 0x4a4a6e);
        this.modalContainer.add(this.modalBackground);

        // Заголовок события
        this.titleText = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 - 150,
            '',
            {
                fontSize: '24px',
                fill: '#ffffff',
                fontWeight: 'bold',
                align: 'center'
            }
        );
        this.titleText.setOrigin(0.5);
        this.modalContainer.add(this.titleText);

        // Описание события
        this.descriptionText = this.scene.add.text(
            this.scene.scale.width / 2,
            this.scene.scale.height / 2 - 80,
            '',
            {
                fontSize: '16px',
                fill: '#cccccc',
                align: 'center',
                wordWrap: { width: modalWidth - 60 }
            }
        );
        this.descriptionText.setOrigin(0.5);
        this.modalContainer.add(this.descriptionText);

        // Контейнер для кнопок выбора
        this.choiceButtons = [];
    }

    showEvent(eventData, onChoiceCallback) {
        if (this.isVisible) return;

        this.currentEventData = eventData;
        this.choiceCallback = onChoiceCallback;
        this.isVisible = true;

        // Обновляем текст
        this.titleText.setText(eventData.title);
        this.descriptionText.setText(eventData.description);

        // Очищаем старые кнопки
        this.clearChoiceButtons();

        // Создаем кнопки для каждого выбора
        this.createChoiceButtons(eventData.choices);

        // Показываем модальное окно с анимацией
        this.modalContainer.setVisible(true);
        this.modalContainer.setAlpha(0);
        this.modalContainer.setScale(0.8);

        this.scene.tweens.add({
            targets: this.modalContainer,
            alpha: 1,
            scaleX: 1,
            scaleY: 1,
            duration: 300,
            ease: 'Back.easeOut'
        });

        // Блокируем ввод игрока
        this.blockPlayerInput();
    }

    createChoiceButtons(choices) {
        const buttonWidth = 500;
        const buttonHeight = 50;
        const buttonSpacing = 60;
        const startY = this.scene.scale.height / 2 - 20;

        choices.forEach((choice, index) => {
            const buttonY = startY + (index * buttonSpacing);
            
            // Фон кнопки
            const buttonBg = this.scene.add.rectangle(
                this.scene.scale.width / 2,
                buttonY,
                buttonWidth,
                buttonHeight,
                0x4a4a6e
            );
            buttonBg.setStrokeStyle(2, 0x6a6a8e);
            buttonBg.setInteractive({ useHandCursor: true });

            // Текст кнопки
            const buttonText = this.scene.add.text(
                this.scene.scale.width / 2,
                buttonY,
                `${index + 1}. ${choice.text}`,
                {
                    fontSize: '14px',
                    fill: '#ffffff',
                    align: 'center',
                    wordWrap: { width: buttonWidth - 20 }
                }
            );
            buttonText.setOrigin(0.5);

            // Эффекты наведения
            buttonBg.on('pointerover', () => {
                buttonBg.setFillStyle(0x5a5a7e);
                buttonText.setColor('#ffff88');
            });

            buttonBg.on('pointerout', () => {
                buttonBg.setFillStyle(0x4a4a6e);
                buttonText.setColor('#ffffff');
            });

            // Обработка клика
            buttonBg.on('pointerdown', () => {
                this.onChoiceSelected(index);
            });

            // Сохраняем ссылки для последующего удаления
            this.choiceButtons.push(buttonBg, buttonText);
            this.modalContainer.add(buttonBg);
            this.modalContainer.add(buttonText);
        });

        // Добавляем обработчик клавиш для числовых выборов
        this.setupKeyboardInput(choices.length);
    }

    setupKeyboardInput(choicesCount) {
        // Удаляем предыдущие обработчики
        if (this.keyboardHandler) {
            this.scene.input.keyboard.off('keydown', this.keyboardHandler);
        }

        this.keyboardHandler = (event) => {
            if (!this.isVisible) return;

            const keyCode = event.code;
            let choiceIndex = -1;

            // Обработка цифровых клавиш
            if (keyCode >= 'Digit1' && keyCode <= 'Digit9') {
                choiceIndex = parseInt(keyCode.replace('Digit', '')) - 1;
            } else if (keyCode >= 'Numpad1' && keyCode <= 'Numpad9') {
                choiceIndex = parseInt(keyCode.replace('Numpad', '')) - 1;
            }

            if (choiceIndex >= 0 && choiceIndex < choicesCount) {
                this.onChoiceSelected(choiceIndex);
            }
        };

        this.scene.input.keyboard.on('keydown', this.keyboardHandler);
    }

    onChoiceSelected(choiceIndex) {
        if (!this.isVisible || !this.choiceCallback) return;

        // Визуальная обратная связь - подсветка выбранной кнопки
        const selectedButtonBg = this.choiceButtons[choiceIndex * 2];
        if (selectedButtonBg) {
            selectedButtonBg.setFillStyle(0x88ff88);
            this.scene.time.delayedCall(200, () => {
                this.hideEvent();
                this.choiceCallback(choiceIndex);
            });
        }
    }

    hideEvent() {
        if (!this.isVisible) return;

        this.isVisible = false;

        // Анимация скрытия
        this.scene.tweens.add({
            targets: this.modalContainer,
            alpha: 0,
            scaleX: 0.8,
            scaleY: 0.8,
            duration: 200,
            ease: 'Back.easeIn',
            onComplete: () => {
                this.modalContainer.setVisible(false);
                this.clearChoiceButtons();
                this.unblockPlayerInput();
            }
        });

        // Удаляем обработчик клавиш
        if (this.keyboardHandler) {
            this.scene.input.keyboard.off('keydown', this.keyboardHandler);
            this.keyboardHandler = null;
        }
    }

    clearChoiceButtons() {
        this.choiceButtons.forEach(button => {
            if (button && button.destroy) {
                button.destroy();
            }
        });
        this.choiceButtons = [];
    }

    blockPlayerInput() {
        // Блокируем движение игрока
        if (this.scene.player) {
            this.scene.player.inputEnabled = false;
        }
    }

    unblockPlayerInput() {
        // Разблокируем движение игрока
        if (this.scene.player) {
            this.scene.player.inputEnabled = true;
        }
    }

    isEventVisible() {
        return this.isVisible;
    }

    destroy() {
        if (this.keyboardHandler) {
            this.scene.input.keyboard.off('keydown', this.keyboardHandler);
        }
        
        this.clearChoiceButtons();
        
        if (this.modalContainer) {
            this.modalContainer.destroy();
        }
    }
}
