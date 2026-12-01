import type { CharacterInput } from "../types/character";

export const defaultCharacter: CharacterInput = {
    name: "",
    system: "D&D 5e (2014)",

    race: "",
    characterClass: "",
    subclass: "",
    background: "",
    alignment: "",
    level: 1,

    hp: 1,
    maxHp: 1,
    temporaryHp: 0,

    armorClass: 10,
    speed: 30,

    stats: {
        STR: 10,
        DEX: 10,
        CON: 10,
        INT: 10,
        WIS: 10,
        CHA: 10
    },

    inventory: [],
    abilities: [],
    notes: ""
};