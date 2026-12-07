import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "react-oidc-context";

import { api, ApiError } from "../services/api";
import type { Character, AbilityScores } from "../types/character";

const abilityNames: (keyof AbilityScores)[] = [
    "STR",
    "DEX",
    "CON",
    "INT",
    "WIS",
    "CHA"
];

function getModifier(score: number): number {
    return Math.floor((score - 10) / 2);
}

function formatModifier(modifier: number): string {
    return modifier >= 0 ? `+${modifier}` : `${modifier}`;
}

export default function SharedCharacter() {

    const { ownerId, id } = useParams();

    const auth = useAuth();
    const token = auth.user?.id_token;

    const [character, setCharacter] = useState<Character | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    // Retrieve the shared character

    useEffect(() => {

        setCharacter(null);
        setError("");

        if (!ownerId || !id || !token) {
            setError("Missing character information or authentication.");
            setLoading(false);
            return;
        }

        let cancelled = false;

        async function loadCharacter(
            characterOwnerId: string,
            characterId: string,
            authToken: string
        ) {

            setLoading(true);

            try {

                const result = await api.getSharedCharacter(
                    characterOwnerId,
                    characterId,
                    authToken
                );

                if (!cancelled) {
                    setCharacter(result);
                }

            } catch (err) {

                if (!cancelled) {

                    if (
                        err instanceof ApiError &&
                        (err.status === 404 || err.status === 403)
                    ) {
                        setError(
                            "This character does not exist or you no longer have access."
                        );
                    } else {
                        setError(
                            err instanceof Error
                                ? err.message
                                : "Failed to load shared character."
                        );
                    }

                }

            } finally {

                if (!cancelled) {
                    setLoading(false);
                }

            }
        }

        void loadCharacter(ownerId, id, token);

        return () => {
            cancelled = true;
        };

    }, [ownerId, id, token]);


    if (loading) {
        return <p>Loading shared character...</p>;
    }


    if (error || !character) {

        return (
            <main>

                <Link to="/dashboard">
                    Back to Dashboard
                </Link>

                <h1>Unable to Load Character</h1>

                <p role="alert">
                    {error || "Character not found."}
                </p>

            </main>
        );

    }


    const proficiencyBonus =
        2 + Math.floor((character.level - 1) / 4);

    const initiative = getModifier(character.stats.DEX);


    return (
        <main className="shared-character">

            <Link className="back-link" to="/dashboard">
                &lt; Back to Dashboard
            </Link>


            {/* Character identity */}

            <header className="editor-heading">

                <h1>{character.name}</h1>

                <span className="readonly-badge">
                    Shared Character — Read Only
                </span>

                <p>{character.system}</p>

                <p>
                    Level {character.level}{" "}
                    {character.race}{" "}
                    {character.characterClass}
                </p>

            </header>


            {/* General information */}

            <section className="form-section">

                <h2>Character Information</h2>

                <dl className="character-details">

                    <dt>Race</dt>
                    <dd>{character.race || "Not specified"}</dd>

                    <dt>Class</dt>
                    <dd>{character.characterClass || "Not specified"}</dd>

                    <dt>Subclass</dt>
                    <dd>{character.subclass || "Not specified"}</dd>

                    <dt>Background</dt>
                    <dd>{character.background || "Not specified"}</dd>

                    <dt>Alignment</dt>
                    <dd>{character.alignment || "Not specified"}</dd>

                    <dt>Level</dt>
                    <dd>{character.level}</dd>

                    <dt>Proficiency Bonus</dt>
                    <dd>{formatModifier(proficiencyBonus)}</dd>

                </dl>

            </section>


            {/* Combat statistics */}

            <section className="form-section">

                <h2>Combat Statistics</h2>

                <dl className="character-details">

                    <dt>Hit Points</dt>
                    <dd>
                        {character.hp} / {character.maxHp}
                    </dd>

                    <dt>Temporary Hit Points</dt>
                    <dd>{character.temporaryHp}</dd>

                    <dt>Armor Class</dt>
                    <dd>{character.armorClass}</dd>

                    <dt>Base Initiative</dt>
                    <dd>{formatModifier(initiative)}</dd>

                    <dt>Speed</dt>
                    <dd>{character.speed} ft.</dd>

                </dl>

            </section>


            {/* Ability scores */}

            <section className="form-section">

                <h2>Ability Scores</h2>

                <table className="ability-table">

                    <thead>
                        <tr>
                            <th>Ability</th>
                            <th>Score</th>
                            <th>Modifier</th>
                        </tr>
                    </thead>

                    <tbody>

                        {abilityNames.map(ability => (

                            <tr key={ability}>

                                <th scope="row">{ability}</th>

                                <td>{character.stats[ability]}</td>

                                <td>
                                    {formatModifier(
                                        getModifier(character.stats[ability])
                                    )}
                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </section>


            {/* Inventory */}

            <section className="form-section">

                <h2>Inventory</h2>

                {character.inventory.length === 0 ? (

                    <p>No inventory items.</p>

                ) : (

                    <ul>

                        {character.inventory.map((item, index) => (
                            <li key={index}>{item}</li>
                        ))}

                    </ul>

                )}

            </section>


            {/* Abilities and features */}

            <section className="form-section">

                <h2>Abilities and Features</h2>

                {character.abilities.length === 0 ? (

                    <p>No abilities or features recorded.</p>

                ) : (

                    <ul>

                        {character.abilities.map((ability, index) => (
                            <li key={index}>{ability}</li>
                        ))}

                    </ul>

                )}

            </section>


            {/* Character notes */}

            <section className="form-section">

                <h2>Notes</h2>

                <p className="character-notes">
                    {character.notes || "No notes recorded."}
                </p>

            </section>


            <footer className="character-footer">

                <p>
                    Last updated:{" "}
                    {new Date(character.updatedAt).toLocaleString()}
                </p>

            </footer>

        </main>
    );
}