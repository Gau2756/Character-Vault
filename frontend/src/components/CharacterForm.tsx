import { useState } from "react";
import type { FormEvent } from "react";

import type {
    CharacterInput,
    AbilityScores
} from "../types/character";


interface Props {
    initialValues: CharacterInput;
    onSubmit: (character: CharacterInput) => void | Promise<void>;
    onCancel: () => void;
}

const abilityNames: Record<keyof AbilityScores, string> = {
    STR: "Strength",
    DEX: "Dexterity",
    CON: "Constitution",
    INT: "Intelligence",
    WIS: "Wisdom",
    CHA: "Charisma"
};

const races = [
    "Dragonborn",
    "Dwarf",
    "Elf",
    "Gnome",
    "Half-Elf",
    "Half-Orc",
    "Halfling",
    "Human",
    "Tiefling"
];

const classes = [
    "Barbarian",
    "Bard",
    "Cleric",
    "Druid",
    "Fighter",
    "Monk",
    "Paladin",
    "Ranger",
    "Rogue",
    "Sorcerer",
    "Warlock",
    "Wizard"
];

const alignments = [
    "Lawful Good",
    "Neutral Good",
    "Chaotic Good",
    "Lawful Neutral",
    "True Neutral",
    "Chaotic Neutral",
    "Lawful Evil",
    "Neutral Evil",
    "Chaotic Evil"
];

function abilityModifier(score: number): number {
    return Math.floor((score - 10) / 2);
}

function formatModifier(value: number): string {
    return value >= 0 ? `+${value}` : `${value}`;
}

export default function CharacterForm({
    initialValues,
    onSubmit,
    onCancel
}: Props) {

    const [character, setCharacter] =
        useState<CharacterInput>(initialValues);

    const [newItem, setNewItem] = useState("");
    const [newAbility, setNewAbility] = useState("");

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    function updateField<K extends keyof CharacterInput>(
        field: K,
        value: CharacterInput[K]
    ) {
        setCharacter(previous => ({
            ...previous,
            [field]: value
        }));
    }

    function updateStat(
        ability: keyof AbilityScores,
        value: number
    ) {
        setCharacter(previous => ({
            ...previous,
            stats: {
                ...previous.stats,
                [ability]: value
            }
        }));
    }

    function addItem() {
        const item = newItem.trim();

        if (!item) return;

        setCharacter(previous => ({
            ...previous,
            inventory: [...previous.inventory, item]
        }));

        setNewItem("");
    }

    function removeItem(index: number) {
        setCharacter(previous => ({
            ...previous,
            inventory: previous.inventory.filter(
                (_, i) => i !== index
            )
        }));
    }

    function addAbility() {
        const ability = newAbility.trim();

        if (!ability) return;

        setCharacter(previous => ({
            ...previous,
            abilities: [...previous.abilities, ability]
        }));

        setNewAbility("");
    }

    function removeAbility(index: number) {
        setCharacter(previous => ({
            ...previous,
            abilities: previous.abilities.filter(
                (_, i) => i !== index
            )
        }));
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");

        if (!character.name.trim()) {
            setError("Character name is required.");
            return;
        }

        if (character.hp > character.maxHp) {
            setError("Current HP cannot exceed maximum HP.");
            return;
        }

        setSaving(true);

        try {
            await onSubmit({
                ...character,
                name: character.name.trim()
            });
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not save character."
            );
        } finally {
            setSaving(false);
        }
    }

    const initiative = abilityModifier(
        character.stats.DEX
    );

    const proficiency =
        2 + Math.floor((character.level - 1) / 4);

    return (
        <form
            className="character-form"
            onSubmit={handleSubmit}
        >

            <fieldset disabled={saving}>

                {/* Character Information */}

                <section className="form-section">

                    <h2>Character Information</h2>

                    <div className="form-grid">

                        <label>
                            Character Name

                            <input
                                required
                                value={character.name}
                                onChange={event =>
                                    updateField(
                                        "name",
                                        event.target.value
                                    )
                                }
                            />
                        </label>

                        <label>
                            Level

                            <input
                                type="number"
                                min={1}
                                max={20}
                                required
                                value={character.level}
                                onChange={event =>
                                    updateField(
                                        "level",
                                        Number(event.target.value)
                                    )
                                }
                            />
                        </label>

                        <label>
                            Race

                            <input
                                list="dnd-races"
                                required
                                value={character.race}
                                onChange={event =>
                                    updateField(
                                        "race",
                                        event.target.value
                                    )
                                }
                            />

                            <datalist id="dnd-races">
                                {races.map(race => (
                                    <option
                                        key={race}
                                        value={race}
                                    />
                                ))}
                            </datalist>
                        </label>

                        <label>
                            Class

                            <select
                                required
                                value={character.characterClass}
                                onChange={event =>
                                    setCharacter(previous => ({
                                        ...previous,
                                        characterClass:
                                            event.target.value,
                                        subclass: ""
                                    }))
                                }
                            >
                                <option value="">
                                    Select Class
                                </option>

                                {classes.map(characterClass => (
                                    <option
                                        key={characterClass}
                                        value={characterClass}
                                    >
                                        {characterClass}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Subclass

                            <input
                                value={character.subclass}
                                onChange={event =>
                                    updateField(
                                        "subclass",
                                        event.target.value
                                    )
                                }
                            />
                        </label>

                        <label>
                            Background

                            <input
                                value={character.background}
                                onChange={event =>
                                    updateField(
                                        "background",
                                        event.target.value
                                    )
                                }
                            />
                        </label>

                        <label>
                            Alignment

                            <select
                                value={character.alignment}
                                onChange={event =>
                                    updateField(
                                        "alignment",
                                        event.target.value
                                    )
                                }
                            >
                                <option value="">
                                    Select Alignment
                                </option>

                                {alignments.map(alignment => (
                                    <option
                                        key={alignment}
                                        value={alignment}
                                    >
                                        {alignment}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Game System

                            <input
                                value={character.system}
                                readOnly
                            />
                        </label>

                    </div>
                </section>

                {/* Ability Scores */}

                <section className="form-section">

                    <h2>Ability Scores</h2>

                    <div className="ability-grid">

                        {(Object.keys(abilityNames) as
                            (keyof AbilityScores)[]
                        ).map(ability => (

                            <label
                                className="ability-input"
                                key={ability}
                            >

                                {abilityNames[ability]}

                                <input
                                    type="number"
                                    min={1}
                                    max={30}
                                    required
                                    value={character.stats[ability]}
                                    onChange={event =>
                                        updateStat(
                                            ability,
                                            Number(event.target.value)
                                        )
                                    }
                                />

                                <span className="modifier">
                                    {formatModifier(
                                        abilityModifier(
                                            character.stats[ability]
                                        )
                                    )}
                                </span>

                            </label>
                        ))}

                    </div>

                    <p>
                        Proficiency Bonus:{" "}
                        {formatModifier(proficiency)}
                    </p>

                </section>

                {/* Combat Statistics */}

                <section className="form-section">

                    <h2>Combat Statistics</h2>

                    <div className="form-grid">

                        <label>
                            Current HP

                            <input
                                type="number"
                                min={0}
                                max={character.maxHp}
                                required
                                value={character.hp}
                                onChange={event =>
                                    updateField(
                                        "hp",
                                        Number(event.target.value)
                                    )
                                }
                            />
                        </label>

                        <label>
                            Maximum HP

                            <input
                                type="number"
                                min={1}
                                required
                                value={character.maxHp}
                                onChange={event =>
                                    updateField(
                                        "maxHp",
                                        Number(event.target.value)
                                    )
                                }
                            />
                        </label>

                        <label>
                            Temporary HP

                            <input
                                type="number"
                                min={0}
                                required
                                value={character.temporaryHp}
                                onChange={event =>
                                    updateField(
                                        "temporaryHp",
                                        Number(event.target.value)
                                    )
                                }
                            />
                        </label>

                        <label>
                            Armor Class

                            <input
                                type="number"
                                min={0}
                                required
                                value={character.armorClass}
                                onChange={event =>
                                    updateField(
                                        "armorClass",
                                        Number(event.target.value)
                                    )
                                }
                            />
                        </label>

                        <label>
                            Speed (ft.)

                            <input
                                type="number"
                                min={0}
                                required
                                value={character.speed}
                                onChange={event =>
                                    updateField(
                                        "speed",
                                        Number(event.target.value)
                                    )
                                }
                            />
                        </label>

                        <label>
                            Base Initiative

                            <input
                                value={formatModifier(initiative)}
                                readOnly
                            />
                        </label>

                    </div>

                </section>

                {/* Inventory */}

                <section className="form-section">

                    <h2>Equipment & Inventory</h2>

                    <div className="add-item">

                        <input
                            aria-label="New inventory item"
                            placeholder="Enter equipment or item"
                            value={newItem}
                            onChange={event =>
                                setNewItem(event.target.value)
                            }
                            onKeyDown={event => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    addItem();
                                }
                            }}
                        />

                        <button
                            type="button"
                            onClick={addItem}
                        >
                            Add
                        </button>

                    </div>

                    {character.inventory.map((item, index) => (

                        <div
                            className="list-item"
                            key={index}
                        >

                            <span>{item}</span>

                            <button
                                type="button"
                                onClick={() => removeItem(index)}
                            >
                                Remove
                            </button>

                        </div>

                    ))}

                </section>

                {/* Features and Abilities */}

                <section className="form-section">

                    <h2>Features & Abilities</h2>

                    <div className="add-item">

                        <input
                            aria-label="New ability"
                            placeholder="Enter feature or ability"
                            value={newAbility}
                            onChange={event =>
                                setNewAbility(event.target.value)
                            }
                            onKeyDown={event => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    addAbility();
                                }
                            }}
                        />

                        <button
                            type="button"
                            onClick={addAbility}
                        >
                            Add
                        </button>

                    </div>

                    {character.abilities.map((ability, index) => (

                        <div
                            className="list-item"
                            key={index}
                        >

                            <span>{ability}</span>

                            <button
                                type="button"
                                onClick={() => removeAbility(index)}
                            >
                                Remove
                            </button>

                        </div>

                    ))}

                </section>

                {/* Character Notes */}

                <section className="form-section">

                    <h2>Character Notes</h2>

                    <textarea
                        aria-label="Character notes"
                        rows={6}
                        placeholder="Backstory, campaign notes, etc."
                        value={character.notes}
                        onChange={event =>
                            updateField(
                                "notes",
                                event.target.value
                            )
                        }
                    />

                </section>

                {error && (
                    <p className="form-error" role="alert">
                        {error}
                    </p>
                )}

                <div className="form-actions">

                    <button
                        type="button"
                        className="cancel-button"
                        onClick={onCancel}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="save-button"
                    >
                        {saving ? "Saving..." : "Save Character"}
                    </button>

                </div>

            </fieldset>

        </form>
    );
}