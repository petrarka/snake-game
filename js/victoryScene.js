// Сцена победы в игре
export class VictoryScene extends Phaser.Scene {
    constructor() {
        super({ key: 'VictoryScene' });
        this.soundEnabled = true;
        this.finalScore = 0;
    }

    init(data) {
        if (data && data.soundEnabled !== undefined) {
            this.soundEnabled = data.soundEnabled;
            this.sound.mute = !this.soundEnabled;
        }
        
        if (data && data.finalScore !== undefined) {
            this.finalScore = data.finalScore;
        }
    }

    preload() {
        // Загружаем изображение короля
        this.load.image('king', 'images/king.png');
    }

    create() {
        this.showVictorySlide();
        this.setupControls();
    }

    showVictorySlide() {
        // Фон
        this.add.rectangle(
            this.scale.width / 2,
            this.scale.height / 2,
            this.scale.width,
            this.scale.height,
            0x000000
        );

        // Фоновое изображение короля
        const bgImage = this.add.image(this.scale.width / 2, this.scale.height / 2, 'king');
        
        // Масштабируем изображение чтобы покрыть весь экран
        const scaleX = this.scale.width / bgImage.width;
        const scaleY = this.scale.height / bgImage.height;
        const scale = Math.max(scaleX, scaleY);
        bgImage.setScale(scale);
        bgImage.setAlpha(0.3); // Делаем полупрозрачным для читаемости текста

        // Затемняющий оверлей для лучшей читаемости
        this.add.rectangle(
            this.scale.width / 2,
            this.scale.height / 2,
            this.scale.width,
            this.scale.height,
            0x000000,
            0.3
        );

        // Заголовок экрана победы
        const title = this.add.text(
            this.scale.width / 2,
            80,
            'НОВЫЙ ВЛАСТЕЛИН ЗМЕЙ',
            {
                fontSize: '36px',
                fill: '#FFD700',
                fontWeight: 'bold',
                align: 'center',
                stroke: '#000000',
                strokeThickness: 3
            }
        );
        title.setOrigin(0.5);

        // Текст победы
        const victoryText = [
            'Битва окончена! Вражеский предводитель повержен,',
            'его клан рассеян по всем землям. Божественные',
            'артефакты принадлежат теперь только вам!',
            '',
            'Взойдя на трон из кристаллизованного меда, вы',
            'провозглашаете себя Императором Всех Змей.',
            'В ваших владениях - все секреты небесной выпечки,',
            'все магические рецепты древних богов.',
            '',
            'Пусть ваше правление будет сладким, а враги',
            'познают горечь поражения!',
            '',
            'ВЫ - ПОВЕЛИТЕЛЬ БОЖЕСТВЕННЫХ ЛАКОМСТВ!'
        ];

        const textContent = victoryText.join('\n');
        const bodyText = this.add.text(
            this.scale.width / 2,
            this.scale.height / 2 + 10,
            textContent,
            {
                fontSize: '18px',
                fill: '#FFFFFF',
                align: 'center',
                lineSpacing: 5,
                stroke: '#000000',
                strokeThickness: 2,
                wordWrap: { width: this.scale.width - 100 }
            }
        );
        bodyText.setOrigin(0.5);

        // Финальный счет
        const scoreText = this.add.text(
            this.scale.width / 2,
            this.scale.height / 2 + 200,
            `Финальный счет: ${this.finalScore}`,
            {
                fontSize: '24px',
                fill: '#FFD700',
                fontWeight: 'bold',
                align: 'center',
                stroke: '#000000',
                strokeThickness: 2
            }
        );
        scoreText.setOrigin(0.5);

        // Кнопки управления
        this.createNavigationButton(
            this.scale.width / 2 - 100,
            this.scale.height - 80,
            'ИГРАТЬ СНОВА',
            () => this.playAgain()
        );
        
        this.createNavigationButton(
            this.scale.width / 2 + 100,
            this.scale.height - 80,
            'В МЕНЮ',
            () => this.returnToMenu()
        );

        // Инструкция
        this.add.text(
            this.scale.width / 2,
            this.scale.height - 30,
            'ENTER - играть снова, ESC - в главное меню',
            {
                fontSize: '14px',
                fill: '#888888',
                align: 'center'
            }
        ).setOrigin(0.5);

        // Анимация появления
        this.tweens.add(
            {
                targets: [title, bodyText, scoreText],
                alpha: { from: 0, to: 1 },
                y: { from: '+=30', to: '-=0' },
                duration: 1000,
                ease: 'Power2'
            }
        );

        // Анимация мерцания для финального текста
        this.time.delayedCall(1500, () => {
            this.tweens.add({
                targets: scoreText,
                alpha: { from: 1, to: 0.7 },
                duration: 1000,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        });
    }

    createNavigationButton(x, y, text, callback) {
        const button = this.add.rectangle(x, y, 150, 40, 0x4CAF50);
        button.setStrokeStyle(2, 0xFFFFFF);
        button.setInteractive({ useHandCursor: true });

        const buttonText = this.add.text(x, y, text, {
            fontSize: '16px',
            fill: '#FFFFFF',
            fontWeight: 'bold'
        });
        buttonText.setOrigin(0.5);

        // Эффекты наведения
        button.on('pointerover', () => {
            button.setFillStyle(0x66BB6A);
            this.tweens.add({
                targets: [button, buttonText],
                scaleX: 1.05,
                scaleY: 1.05,
                duration: 200
            });
        });

        button.on('pointerout', () => {
            button.setFillStyle(0x4CAF50);
            this.tweens.add({
                targets: [button, buttonText],
                scaleX: 1.0,
                scaleY: 1.0,
                duration: 200
            });
        });

        button.on('pointerdown', callback);

        return button;
    }

    setupControls() {
        // Клавиатурная навигация
        this.input.keyboard.on('keydown-ENTER', () => {
            this.playAgain();
        });

        this.input.keyboard.on('keydown-ESC', () => {
            this.returnToMenu();
        });
    }

    playAgain() {
        // Применяем настройки звука к главной игре
        this.sound.mute = !this.soundEnabled;
        
        // Запускаем новую игру
        this.scene.start('WorldMap');
    }

    returnToMenu() {
        this.scene.start('MainMenu');
    }
}
