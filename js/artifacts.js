// Система артефактов для игры
export class Artifact {
    constructor(id, name, description, price, effects) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.price = price;
        this.effects = effects;
        this.icon = this.getIcon();
    }

    getIcon() {
        switch(this.id) {
            case 'horn_of_plenty':
                return '🎺';
            case 'gourmet_menu':
                return '📜';
            case 'double_portion':
                return '🍽️';
            default:
                return '✨';
        }
    }
}

// Конфигурация артефактов
export const ARTIFACT_CONFIGS = {
    horn_of_plenty: {
        id: 'horn_of_plenty',
        name: 'Рог изобилия',
        description: 'Еда спавнится в 2 раза больше, но очки дает в 2 раза меньше',
        price: 1500,
        effects: {
            foodSpawnMultiplier: 2.0,
            pointsMultiplier: 0.5,
            maxFoodMultiplier: 2.0
        }
    },
    gourmet_menu: {
        id: 'gourmet_menu',
        name: 'Меню гурмана',
        description: 'Спавнится только еда с эффектами',
        price: 2000,
        effects: {
            onlyEffectFood: true
        }
    },
    double_portion: {
        id: 'double_portion',
        name: 'Двойная порция',
        description: 'Баффы от еды действуют в 2 раза дольше и сильнее',
        price: 2500,
        effects: {
            uniqueFoodMultiplier: 2.0,
            effectDurationMultiplier: 2.0
        }
    }
};

// Менеджер артефактов
export class ArtifactManager {
    constructor() {
        this.availableArtifacts = new Map();
        this.initializeArtifacts();
    }

    initializeArtifacts() {
        // Создаем артефакты из конфигурации
        for (const [id, config] of Object.entries(ARTIFACT_CONFIGS)) {
            const artifact = new Artifact(
                config.id,
                config.name,
                config.description,
                config.price,
                config.effects
            );
            this.availableArtifacts.set(id, artifact);
        }
    }

    getArtifact(id) {
        return this.availableArtifacts.get(id);
    }

    getAllArtifacts() {
        return Array.from(this.availableArtifacts.values());
    }

    getAvailableArtifacts(ownedArtifacts = []) {
        // Возвращаем артефакты, которые игрок еще не купил
        return this.getAllArtifacts().filter(artifact => 
            !ownedArtifacts.includes(artifact.id)
        );
    }
}

// Класс для управления активными артефактами игрока
export class PlayerArtifacts {
    constructor() {
        this.ownedArtifacts = new Set(); // Множество ID купленных артефактов
        this.artifactManager = new ArtifactManager();
    }

    buyArtifact(artifactId) {
        if (this.hasArtifact(artifactId)) {
            return false; // Уже куплен
        }
        
        this.ownedArtifacts.add(artifactId);
        return true;
    }

    hasArtifact(artifactId) {
        return this.ownedArtifacts.has(artifactId);
    }

    getOwnedArtifacts() {
        return Array.from(this.ownedArtifacts);
    }

    getOwnedArtifactObjects() {
        return this.getOwnedArtifacts()
            .map(id => this.artifactManager.getArtifact(id))
            .filter(artifact => artifact !== undefined);
    }

    // Получить суммарные эффекты всех артефактов
    getCombinedEffects() {
        const effects = {
            foodSpawnMultiplier: 1.0,
            pointsMultiplier: 1.0,
            maxFoodMultiplier: 1.0,
            onlyEffectFood: false,
            uniqueFoodMultiplier: 1.0,
            effectDurationMultiplier: 1.0
        };

        for (const artifactId of this.ownedArtifacts) {
            const artifact = this.artifactManager.getArtifact(artifactId);
            if (artifact) {
                // Применяем мультипликаторы
                if (artifact.effects.foodSpawnMultiplier) {
                    effects.foodSpawnMultiplier *= artifact.effects.foodSpawnMultiplier;
                }
                if (artifact.effects.pointsMultiplier) {
                    effects.pointsMultiplier *= artifact.effects.pointsMultiplier;
                }
                if (artifact.effects.maxFoodMultiplier) {
                    effects.maxFoodMultiplier *= artifact.effects.maxFoodMultiplier;
                }
                if (artifact.effects.uniqueFoodMultiplier) {
                    effects.uniqueFoodMultiplier *= artifact.effects.uniqueFoodMultiplier;
                }
                if (artifact.effects.effectDurationMultiplier) {
                    effects.effectDurationMultiplier *= artifact.effects.effectDurationMultiplier;
                }
                
                // Булевые эффекты
                if (artifact.effects.onlyEffectFood) {
                    effects.onlyEffectFood = true;
                }
            }
        }

        return effects;
    }

    // Проверить, влияет ли артефакт на спавн еды
    shouldModifyFoodSpawn() {
        const effects = this.getCombinedEffects();
        return effects.foodSpawnMultiplier !== 1.0 || 
               effects.maxFoodMultiplier !== 1.0 || 
               effects.onlyEffectFood;
    }

    // Проверить, влияет ли артефакт на очки
    shouldModifyPoints() {
        const effects = this.getCombinedEffects();
        return effects.pointsMultiplier !== 1.0;
    }

    // Проверить, влияет ли артефакт на эффекты еды
    shouldModifyFoodEffects() {
        const effects = this.getCombinedEffects();
        return effects.uniqueFoodMultiplier !== 1.0 || 
               effects.effectDurationMultiplier !== 1.0;
    }

    // Сохранение/загрузка данных
    getSaveData() {
        return {
            ownedArtifacts: Array.from(this.ownedArtifacts)
        };
    }

    loadSaveData(data) {
        if (data && data.ownedArtifacts) {
            this.ownedArtifacts = new Set(data.ownedArtifacts);
        }
    }

    // Получить описание активных эффектов для UI
    getActiveEffectsDescription() {
        const effects = this.getCombinedEffects();
        const descriptions = [];

        if (effects.foodSpawnMultiplier !== 1.0) {
            descriptions.push(`Спавн еды: x${effects.foodSpawnMultiplier.toFixed(1)}`);
        }
        if (effects.pointsMultiplier !== 1.0) {
            descriptions.push(`Очки: x${effects.pointsMultiplier.toFixed(1)}`);
        }
        if (effects.onlyEffectFood) {
            descriptions.push('Только еда с эффектами');
        }
        if (effects.uniqueFoodMultiplier !== 1.0) {
            descriptions.push(`Эффекты уникальной еды: x${effects.uniqueFoodMultiplier.toFixed(1)}`);
        }

        return descriptions.join(', ');
    }
}
