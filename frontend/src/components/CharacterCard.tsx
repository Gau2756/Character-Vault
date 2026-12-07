import { Link } from "react-router-dom";
import type { Character, AbilityScores } from "../types/character";


const abilityOrder: (keyof AbilityScores)[] = [
    "STR",
    "DEX",
    "CON",
    "INT",
    "WIS",
    "CHA"
];

interface Props {
    character: Character;
    onDelete: (id: string) => void;
}

function abilityModifier(score: number): number {
    return Math.floor((score - 10) / 2);
}

function proficiencyBonus(level: number): number {
    return 2 + Math.floor((level - 1) / 4);
}

function formatModifier(value: number): string {
    return value >= 0 ? `+${value}` : `${value}`;
}

export default function CharacterCard({
    character,
    onDelete
}: Props) {

    const hpPercentage = character.maxHp > 0
        ? Math.min(
            100,
            Math.max(0, character.hp / character.maxHp * 100)
        )
        : 0;

    const initiative = abilityModifier(
        character.stats.DEX
    );

    return (
        <article className="character-card">

            <div className="character-header">
                <h2>{character.name}</h2>

                <p>
                    Level {character.level} ·{" "}
                    {character.race} ·{" "}
                    {character.characterClass}
                </p>

                {(character.background || character.alignment) && (
                    <p>
                        {[character.background, character.alignment]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                )}
            </div>

            <div className="character-health">
                <div className="health-label">
                    <span>Hit Points</span>

                    <span>
                        {character.hp} / {character.maxHp}
                    </span>
                </div>

                <div className="health-bar">
                    <div
                        className="health-fill"
                        style={{
                            width: `${hpPercentage}%`
                        }}
                    />
                </div>

                {character.temporaryHp > 0 && (
                    <p>
                        Temporary HP: {character.temporaryHp}
                    </p>
                )}
            </div>

            <div className="combat-stats">

                <div className="stat-box">
                    <strong>{character.armorClass}</strong>
                    <span>Armor Class</span>
                </div>

                <div className="stat-box">
                    <strong>
                        {formatModifier(initiative)}
                    </strong>
                    <span>Initiative</span>
                </div>

                <div className="stat-box">
                    <strong>{character.speed} ft.</strong>
                    <span>Speed</span>
                </div>

            </div>

            <div className="ability-scores">

                {abilityOrder.map(ability => (

                    <div
                        className="ability-box"
                        key={ability}
                    >

                        <span>{ability}</span>

                        <strong>
                            {character.stats[ability]}
                        </strong>

                        <span>
                            {formatModifier(
                                abilityModifier(character.stats[ability])
                            )}
                        </span>

                    </div>

                ))}

            </div>

            <div className="proficiency">
                <span>Proficiency Bonus</span>

                <strong>
                    {formatModifier(
                        proficiencyBonus(character.level)
                    )}
                </strong>
            </div>

            <div className="character-actions">
                <Link
                    className="edit-button"
                    to={`/characters/${character.id}`}
                >
                    Edit Character
                </Link>

                <button
                    className="delete-button"
                    onClick={() => {
                        if (window.confirm(
                            `Delete ${character.name}?`
                        )) {
                            onDelete(character.id);
                        }
                    }}
                >
                    Delete
                </button>
            </div>

        </article>
    );
}