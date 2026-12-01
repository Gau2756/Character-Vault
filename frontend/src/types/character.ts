export interface AbilityScores {
    STR: number;
    DEX: number;
    CON: number;
    INT: number;
    WIS: number;
    CHA: number;
}

export interface Character {
    id: string;
    name: string;
    system: string;

    race: string;
    characterClass: string;
    subclass: string;
    background: string;
    alignment: string;
    level: number;

    hp: number;
    maxHp: number;
    temporaryHp: number;

    armorClass: number;
    speed: number;

    stats: AbilityScores;

    inventory: string[];
    abilities: string[];
    notes: string;

    updatedAt: string;
}

export type CharacterInput = Omit<
    Character,
    "id" | "updatedAt"
>;

export interface SharedCharacter {
    ownerId: string;
    characterId: string;
    name: string;
}

export interface ExportJob {
    jobId: string;
    status: "QUEUED" | "DONE" | "FAILED";
    downloadUrl?: string;
}