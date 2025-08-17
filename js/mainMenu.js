// Главное меню игры
export class MainMenu extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenu' });
        this.soundEnabled = true; // Состояние звука
    }

    preload() {
        // Загружаем изображения для истории
        this.load.image('pekarna', 'images/pekarna.png');
        this.load.image('meteor', 'images/meteor.png');
        this.load.image('battle', 'images/battle.png');
        
        // Загружаем музыку для меню (используем ambient)
        this.load.audio('menuMusic', 'music/ambient.mp3');
    }

    create() {
        // Фон меню
        this.add.rectangle(
            this.scale.width / 2,
            this.scale.height / 2,
            this.scale.width,
            this.scale.height,
            0x1a1a2e
        );

        // Заголовок игры
        const title = this.add.text(
            this.scale.width / 2,
            150,
            'ЗМЕИНАЯ БИТВА\nЗА НЕБЕСНЫЕ ЛАКОМСТВА',
            {
                fontSize: '48px',
                fill: '#FFD700',
                fontWeight: 'bold',
                align: 'center',
                stroke: '#000000',
                strokeThickness: 4
            }
        );
        title.setOrigin(0.5);

        // Подзаголовок
        const subtitle = this.add.text(
            this.scale.width / 2,
            240,
            'Собери артефакты Божественной Пекарни\nи стань величайшим из змеев!',
            {
                fontSize: '20px',
                fill: '#FFFFFF',
                align: 'center',
                fontStyle: 'italic'
            }
        );
        subtitle.setOrigin(0.5);

        // Кнопка "Быстрая игра"
        this.createButton(
            this.scale.width / 2,
            350,
            'БЫСТРАЯ ИГРА',
            0x4CAF50,
            0x66BB6A,
            () => {
                this.startGame();
            }
        );

        // Кнопка "История"
        this.createButton(
            this.scale.width / 2,
            420,
            'ИСТОРИЯ',
            0x2196F3,
            0x42A5F5,
            () => {
                this.showStory();
            }
        );

        // Кнопка звука
        this.soundButton = this.createButton(
            this.scale.width / 2,
            490,
            this.soundEnabled ? '🔊 ЗВУК ВКЛ' : '🔇 ЗВУК ВЫКЛ',
            this.soundEnabled ? 0xFF9800 : 0x757575,
            this.soundEnabled ? 0xFFB74D : 0x9E9E9E,
            () => {
                this.toggleSound();
            }
        );

        // Управление звуком
        this.setupMenuMusic();

        // Инструкции
        this.add.text(
            this.scale.width / 2,
            this.scale.height - 50,
            'Используйте WASD или стрелки для движения в игре',
            {
                fontSize: '16px',
                fill: '#AAAAAA',
                align: 'center'
            }
        ).setOrigin(0.5);

        // Анимация появления
        this.tweens.add({
            targets: [title, subtitle],
            alpha: { from: 0, to: 1 },
            y: { from: '-=50', to: '+=0' },
            duration: 1000,
            ease: 'Back.easeOut'
        });
    }

    createButton(x, y, text, normalColor, hoverColor, callback) {
        const button = this.add.rectangle(x, y, 300, 50, normalColor);
        button.setStrokeStyle(3, 0xFFFFFF);
        button.setInteractive({ useHandCursor: true });

        const buttonText = this.add.text(x, y, text, {
            fontSize: '20px',
            fill: '#FFFFFF',
            fontWeight: 'bold'
        });
        buttonText.setOrigin(0.5);

        // Эффекты наведения
        button.on('pointerover', () => {
            button.setFillStyle(hoverColor);
            this.tweens.add({
                targets: [button, buttonText],
                scaleX: 1.05,
                scaleY: 1.05,
                duration: 200
            });
        });

        button.on('pointerout', () => {
            button.setFillStyle(normalColor);
            this.tweens.add({
                targets: [button, buttonText],
                scaleX: 1.0,
                scaleY: 1.0,
                duration: 200
            });
        });

        button.on('pointerdown', callback);

        // Сохраняем ссылки для обновления текста кнопки звука
        button.buttonText = buttonText;
        
        return button;
    }

    setupMenuMusic() {
        if (this.soundEnabled) {
            try {
                this.menuMusic = this.sound.add('menuMusic', {
                    volume: 0.3,
                    loop: true
                });
                this.menuMusic.play();
            } catch (error) {
                console.warn('⚠️ Ошибка при воспроизведении музыки меню:', error);
            }
        }
    }

    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        
        // Обновляем текст и цвет кнопки
        this.soundButton.buttonText.setText(this.soundEnabled ? '🔊 ЗВУК ВКЛ' : '🔇 ЗВУК ВЫКЛ');
        this.soundButton.setFillStyle(this.soundEnabled ? 0xFF9800 : 0x757575);

        // Управляем музыкой
        if (this.soundEnabled) {
            // Включаем звук и музыку
            this.sound.mute = false;
            if (!this.menuMusic || !this.menuMusic.isPlaying) {
                this.setupMenuMusic();
            }
        } else {
            // Выключаем звук
            this.sound.mute = true;
            if (this.menuMusic && this.menuMusic.isPlaying) {
                this.menuMusic.stop();
            }
        }

        // Сохраняем настройку звука в localStorage
        localStorage.setItem('snakeGameSoundEnabled', this.soundEnabled.toString());
    }

    startGame() {
        // Останавливаем музыку меню
        if (this.menuMusic && this.menuMusic.isPlaying) {
            this.menuMusic.stop();
        }
        
        // Применяем настройки звука к главной игре
        this.sound.mute = !this.soundEnabled;
        
        // Запускаем игру
        this.scene.start('WorldMap');
    }

    showStory() {
        // Останавливаем музыку меню
        if (this.menuMusic && this.menuMusic.isPlaying) {
            this.menuMusic.stop();
        }
        
        // Запускаем сцену истории
        this.scene.start('StoryScene', { soundEnabled: this.soundEnabled });
    }

    init() {
        // Загружаем настройку звука из localStorage
        const savedSoundSetting = localStorage.getItem('snakeGameSoundEnabled');
        if (savedSoundSetting !== null) {
            this.soundEnabled = savedSoundSetting === 'true';
        }
        
        // Применяем настройку звука
        this.sound.mute = !this.soundEnabled;
    }
}
