// Сцена истории игры с слайдшоу
export class StoryScene extends Phaser.Scene {
    constructor() {
        super({ key: 'StoryScene' });
        this.currentSlide = 0;
        this.slides = [];
        this.soundEnabled = true;
    }

    init(data) {
        if (data && data.soundEnabled !== undefined) {
            this.soundEnabled = data.soundEnabled;
            this.sound.mute = !this.soundEnabled;
        }
    }

    preload() {
        // Изображения уже загружены в MainMenu, но загрузим на всякий случай
        this.load.image('pekarna', 'images/pekarna.png');
        this.load.image('meteor', 'images/meteor.png');
        this.load.image('battle', 'images/battle.png');
    }

    create() {
        this.setupSlides();
        this.showSlide(0);
        this.setupControls();
    }

    setupSlides() {
        this.slides = [
            {
                // ЭКРАН 1: ВВЕДЕНИЕ В МИР
                image: 'pekarna',
                title: 'МИР НЕБЕСНЫХ ЛАКОМСТВ',
                text: [
                    'В древние времена над миром змей парила Божественная',
                    'Пекарня - священное место, где искусные боги выпекали',
                    'волшебные сладости. Ароматы ванили и корицы спускались',
                    'с небес, даруя змеям силу и мудрость.',
                    '',
                    'Пекарня была источником всех благ: магические кексы',
                    'давали скорость, печенье защищало от врагов, а торты',
                    'удваивали силу духа. Змеи жили в гармонии, довольствуясь',
                    'крошками, падающими с небесных столов.'
                ]
            },
            {
                // ЭКРАН 2: КАТАСТРОФА
                image: 'meteor',
                title: 'ДЕНЬ ПАДЕНИЯ',
                text: [
                    'Но судьба распорядилась иначе... Огненный метеорит',
                    'пронзил небеса и обрушился на Божественную Пекарню!',
                    'В мгновение ока священное место превратилось в',
                    'дымящиеся руины.',
                    '',
                    'Осколки магических печей, редчайшие ингредиенты и',
                    'божественные артефакты рассыпались по всему змеиному',
                    'миру. Золотые венчики, мифические скалки и кристаллы',
                    'сахара теперь лежали среди обломков.',
                    '',
                    'Эра изобилия закончилась. Началась эра войны.'
                ]
            },
            {
                // ЭКРАН 3: ВОЙНА КЛАНОВ
                image: 'battle',
                title: 'БИТВА ЗА НАСЛЕДИЕ',
                text: [
                    'Из хаоса восстали два могущественных клана:',
                    '',
                    'Золотые Чешуйки - благородные змеи, верящие в',
                    'восстановление древнего порядка. Их глава носит',
                    'корону из карамели.',
                    '',
                    'Алые Клыки - беспощадные воины, жаждущие захватить',
                    'всю божественную силу. Их предводитель украшен',
                    'шоколадными доспехами.',
                    '',
                    'Каждый клан считает себя достойным наследником',
                    'небесной пекарни. Началась  война за последние',
                    'божественные сладости и артефакты богов!'
                ]
            }
        ];
    }

    showSlide(slideIndex) {
        // Очищаем предыдущий контент
        this.children.removeAll(true);

        const slide = this.slides[slideIndex];
        
        // Фон
        this.add.rectangle(
            this.scale.width / 2,
            this.scale.height / 2,
            this.scale.width,
            this.scale.height,
            0x000000
        );

        // Фоновое изображение
        const bgImage = this.add.image(this.scale.width / 2, this.scale.height / 2, slide.image);
        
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
            0.025
        );

        // Заголовок слайда
        const title = this.add.text(
            this.scale.width / 2,
            100,
            slide.title,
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

        // Текст слайда
        const textContent = slide.text.join('\n');
        const bodyText = this.add.text(
            this.scale.width / 2,
            this.scale.height / 2 + 20,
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

        // Индикатор слайдов
        const slideIndicator = this.add.text(
            this.scale.width - 50,
            50,
            `${slideIndex + 1} / ${this.slides.length}`,
            {
                fontSize: '16px',
                fill: '#AAAAAA'
            }
        );
        slideIndicator.setOrigin(1, 0);

        // Кнопки навигации
        if (slideIndex > 0) {
            this.createNavigationButton(
                100,
                this.scale.height - 80,
                '← НАЗАД',
                () => this.previousSlide()
            );
        }

        if (slideIndex < this.slides.length - 1) {
            this.createNavigationButton(
                this.scale.width - 100,
                this.scale.height - 80,
                'ДАЛЕЕ →',
                () => this.nextSlide()
            );
        } else {
            // На последнем слайде показываем кнопки завершения
            this.createNavigationButton(
                this.scale.width / 2 - 100,
                this.scale.height - 80,
                'НАЧАТЬ ИГРУ',
                () => this.startGame()
            );
            
            this.createNavigationButton(
                this.scale.width / 2 + 100,
                this.scale.height - 80,
                'В МЕНЮ',
                () => this.returnToMenu()
            );
        }

        // Инструкция
        this.add.text(
            this.scale.width / 2,
            this.scale.height - 30,
            'Используйте стрелки ← → или кнопки для навигации',
            {
                fontSize: '14px',
                fill: '#888888',
                align: 'center'
            }
        ).setOrigin(0.5);

        // Анимация появления
        this.tweens.add({
            targets: [title, bodyText],
            alpha: { from: 0, to: 1 },
            y: { from: '+=30', to: '-=0' },
            duration: 800,
            ease: 'Power2'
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
        this.input.keyboard.on('keydown-LEFT', () => {
            this.previousSlide();
        });

        this.input.keyboard.on('keydown-RIGHT', () => {
            this.nextSlide();
        });

        this.input.keyboard.on('keydown-ESC', () => {
            this.returnToMenu();
        });

        this.input.keyboard.on('keydown-ENTER', () => {
            if (this.currentSlide === this.slides.length - 1) {
                this.startGame();
            } else {
                this.nextSlide();
            }
        });
    }

    nextSlide() {
        if (this.currentSlide < this.slides.length - 1) {
            this.currentSlide++;
            this.showSlide(this.currentSlide);
        }
    }

    previousSlide() {
        if (this.currentSlide > 0) {
            this.currentSlide--;
            this.showSlide(this.currentSlide);
        }
    }

    startGame() {
        // Применяем настройки звука к главной игре
        this.sound.mute = !this.soundEnabled;
        
        // Запускаем игру
        this.scene.start('WorldMap');
    }

    returnToMenu() {
        this.scene.start('MainMenu');
    }
}
