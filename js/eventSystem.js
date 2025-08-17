// Типы эффектов событий
export const EFFECT_TYPES = {
    SNAKE_SIZE: 'snakeSize',
    SNAKE_SPEED: 'snakeSpeed',
    SNAKE_SHIELD: 'snakeShield',
    SCORE: 'score',
    REVEAL_ROOMS: 'revealRooms'
};

// База событий с выборами
export const EVENTS_DATABASE = [
    {
        id: 'wise_baker',
        title: '🧙‍♂️ Мудрый пекарь',
        description: 'Старый пекарь предлагает вам выбрать один из своих магических рецептов.',
        choices: [
            {
                text: 'Хлеб роста (+2 к размеру змеи)',
                effects: [{ type: EFFECT_TYPES.SNAKE_SIZE, value: 2 }]
            },
            {
                text: 'Щит из теста (+1 щит)',
                effects: [{ type: EFFECT_TYPES.SNAKE_SHIELD, value: 1 }]
            },
            {
                text: 'Отказаться (+50 очков)',
                effects: [{ type: EFFECT_TYPES.SCORE, value: 50 }]
            }
        ]
    },
    {
        id: 'mysterious_elixir',
        title: '🧪 Таинственный эликсир',
        description: 'Вы находите загадочную бутылочку. Выпить или нет?',
        choices: [
            {
                text: 'Выпить смело (случайный эффект)',
                effects: [
                    { type: EFFECT_TYPES.SNAKE_SIZE, value: Math.random() > 0.5 ? 3 : -1 },
                    { type: EFFECT_TYPES.SNAKE_SPEED, value: Math.random() > 0.5 ? 0.2 : -0.1 }
                ]
            },
            {
                text: 'Продать торговцу (+100 очков)',
                effects: [{ type: EFFECT_TYPES.SCORE, value: 100 }]
            }
        ]
    },
    {
        id: 'treasure_map',
        title: '🗺️ Карта сокровищ',
        description: 'Вы нашли древнюю карту, которая может открыть тайные места.',
        choices: [
            {
                text: 'Изучить карту (открыть 3 случайные комнаты)',
                effects: [{ type: EFFECT_TYPES.REVEAL_ROOMS, value: 3 }]
            },
            {
                text: 'Сжечь карту (+1 к скорости)',
                effects: [{ type: EFFECT_TYPES.SNAKE_SPEED, value: 0.15 }]
            }
        ]
    },
    {
        id: 'ancient_oven',
        title: '🏺 Древняя печь',
        description: 'Магическая печь излучает тепло. Вы чувствуете её силу.',
        choices: [
            {
                text: 'Погреться у печи (+1 к скорости)',
                effects: [{ type: EFFECT_TYPES.SNAKE_SPEED, value: 0.1 }]
            },
            {
                text: 'Взять угли (+1 щит)',
                effects: [{ type: EFFECT_TYPES.SNAKE_SHIELD, value: 1 }]
            },
            {
                text: 'Приготовить хлеб (+1 размер)',
                effects: [{ type: EFFECT_TYPES.SNAKE_SIZE, value: 1 }]
            }
        ]
    },
    {
        id: 'spirit_guide',
        title: '👻 Дух-проводник',
        description: 'Призрачный дух предлагает свою помощь в обмен на что-то ценное.',
        choices: [
            {
                text: 'Принять помощь (открыть всю карту, -100 очков)',
                effects: [
                    { type: EFFECT_TYPES.REVEAL_ROOMS, value: 999 },
                    { type: EFFECT_TYPES.SCORE, value: -100 }
                ]
            },
            {
                text: 'Отказаться (+2 размер)',
                effects: [{ type: EFFECT_TYPES.SNAKE_SIZE, value: 2 }]
            }
        ]
    },
    {
        id: 'lucky_coin',
        title: '🪙 Счастливая монета',
        description: 'Блестящая монета лежит на земле. Подбросить её?',
        choices: [
            {
                text: 'Подбросить монету (случайная награда)',
                effects: Math.random() > 0.5 ? 
                    [{ type: EFFECT_TYPES.SCORE, value: 200 }] : 
                    [{ type: EFFECT_TYPES.SNAKE_SHIELD, value: 1 }]
            },
            {
                text: 'Оставить монету (+0.1 скорость)',
                effects: [{ type: EFFECT_TYPES.SNAKE_SPEED, value: 0.1 }]
            }
        ]
    }
];

export class EventSystem {
    constructor(scene) {
        this.scene = scene;
        this.currentEvent = null;
        this.isEventActive = false;
    }

    // Получить случайное событие
    getRandomEvent() {
        const randomIndex = Math.floor(Math.random() * EVENTS_DATABASE.length);
        return { ...EVENTS_DATABASE[randomIndex] };
    }

    // Запустить событие
    startEvent() {
        if (this.isEventActive) return;
        
        this.currentEvent = this.getRandomEvent();
        this.isEventActive = true;
        
        return this.currentEvent;
    }

    // Обработать выбор игрока
    processChoice(choiceIndex) {
        if (!this.currentEvent || !this.isEventActive) return null;
        
        const choice = this.currentEvent.choices[choiceIndex];
        if (!choice) return null;

        const results = {
            choice: choice,
            effects: choice.effects
        };

        // Применить эффекты
        this.applyEffects(choice.effects);
        
        // Завершить событие
        this.endEvent();
        
        return results;
    }

    // Применить эффекты к игроку и игре
    applyEffects(effects) {
        console.log('🎯 Начинаем применение эффектов:', effects);
        
        const player = this.scene.player;
        const game = this.scene;

        if (!player) {
            console.error('❌ Player не найден!');
            return;
        }

        effects.forEach((effect, index) => {
            console.log(`🔄 Применяем эффект ${index + 1}:`, effect);
            
            try {
                switch (effect.type) {
                    case EFFECT_TYPES.SNAKE_SIZE:
                        console.log('📏 Изменяем размер змеи:', effect.value);
                        if (player.modifySnakeSize) {
                            const oldSize = player.snakeStats.size;
                            player.modifySnakeSize(effect.value);
                            console.log(`📏 Размер изменен: ${oldSize} → ${player.snakeStats.size}`);
                        } else {
                            console.error('❌ Метод modifySnakeSize не найден');
                        }
                        break;
                        
                    case EFFECT_TYPES.SNAKE_SPEED:
                        console.log('⚡ Изменяем скорость змеи:', effect.value);
                        if (player.modifySnakeSpeed) {
                            const oldSpeed = player.snakeStats.speed;
                            player.modifySnakeSpeed(effect.value);
                            console.log(`⚡ Скорость изменена: ${oldSpeed} → ${player.snakeStats.speed}`);
                        } else {
                            console.error('❌ Метод modifySnakeSpeed не найден');
                        }
                        break;
                        
                    case EFFECT_TYPES.SNAKE_SHIELD:
                        console.log('🛡️ Изменяем щиты змеи:', effect.value);
                        if (player.modifySnakeShield) {
                            const oldShield = player.snakeStats.shield;
                            player.modifySnakeShield(effect.value);
                            console.log(`🛡️ Щиты изменены: ${oldShield} → ${player.snakeStats.shield}`);
                        } else {
                            console.error('❌ Метод modifySnakeShield не найден');
                        }
                        break;
                        
                    case EFFECT_TYPES.SCORE:
                        console.log('💰 Изменяем очки:', effect.value);
                        const oldScore = game.totalScore;
                        game.totalScore = Math.max(0, game.totalScore + effect.value);
                        console.log(`💰 Очки изменены: ${oldScore} → ${game.totalScore}`);
                        break;
                        
                    case EFFECT_TYPES.REVEAL_ROOMS:
                        console.log('🗺️ Открываем комнаты:', effect.value);
                        if (game.mapRenderer && game.map) {
                            this.revealRandomRooms(effect.value);
                            console.log('🗺️ Комнаты открыты успешно');
                        } else {
                            console.error('❌ MapRenderer или map не найдены');
                        }
                        break;
                        
                    default:
                        console.warn('⚠️ Неизвестный тип эффекта:', effect.type);
                }
                
                console.log(`✅ Эффект ${index + 1} применен успешно`);
                
            } catch (error) {
                console.error(`❌ Ошибка при применении эффекта ${index + 1}:`, error);
            }
        });
        
        console.log('🎯 Все эффекты применены. Финальные характеристики:', player.snakeStats);
    }

    // Открыть случайные комнаты на карте
    revealRandomRooms(count) {
        const game = this.scene;
        const mapSize = game.mapSize;
        const revealedCount = Math.min(count, mapSize * mapSize);
        
        // Собираем все нераскрытые комнаты
        const hiddenRooms = [];
        for (let y = 0; y < mapSize; y++) {
            for (let x = 0; x < mapSize; x++) {
                if (!game.mapRenderer.isRoomRevealed(x, y)) {
                    hiddenRooms.push({x, y});
                }
            }
        }
        
        // Открываем случайные комнаты
        for (let i = 0; i < Math.min(revealedCount, hiddenRooms.length); i++) {
            const randomIndex = Math.floor(Math.random() * hiddenRooms.length);
            const room = hiddenRooms.splice(randomIndex, 1)[0];
            game.mapRenderer.revealRoom(room.x, room.y, game.map);
        }
        
        // Перерисовываем связи
        game.mapRenderer.drawConnections(game.connectionManager.getConnections());
    }

    // Завершить событие
    endEvent() {
        this.currentEvent = null;
        this.isEventActive = false;
    }

    // Проверить, активно ли событие
    isActive() {
        return this.isEventActive;
    }

    // Получить текущее событие
    getCurrentEvent() {
        return this.currentEvent;
    }
}
