import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";
import { Link } from "react-router-dom";

import CharacterCard from "../components/CharacterCard";

import { api } from "../services/api";
import { redirectToCognitoLogout } from "../services/auth";

import type {
    Character,
    SharedCharacter
} from "../types/character";

export default function Dashboard() {

    const auth = useAuth();
    const token = auth.user?.id_token;

    const [characters, setCharacters] = useState<Character[]>([]);

    const [sharedCharacters, setSharedCharacters] =
        useState<SharedCharacter[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [loggingOut, setLoggingOut] = useState(false);


    // Retrieve owned and shared characters

    useEffect(() => {

        if (!token) {
            setLoading(false);
            return;
        }

        let cancelled = false;

        async function loadCharacters(authToken: string) {

            setLoading(true);
            setError("");

            try {

                const [owned, shared] = await Promise.all([
                    api.getCharacters(authToken),
                    api.getSharedCharacters(authToken)
                ]);

                if (!cancelled) {
                    setCharacters(owned);
                    setSharedCharacters(shared);
                }

            } catch (err) {

                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load characters."
                    );
                }

            } finally {

                if (!cancelled) {
                    setLoading(false);
                }

            }
        }

        void loadCharacters(token);

        return () => {
            cancelled = true;
        };

    }, [token]);


    // Delete an owned character

    async function handleDelete(id: string) {

        if (!token || deletingId !== null) {
            return;
        }

        setDeletingId(id);
        setError("");

        try {

            await api.deleteCharacter(id, token);

            setCharacters(previous =>
                previous.filter(character => character.id !== id)
            );

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to delete character."
            );

        } finally {

            setDeletingId(null);

        }
    }


    // Sign out of Cognito

    async function handleLogout() {

        setLoggingOut(true);
        setError("");

        try {

            await auth.removeUser();

            redirectToCognitoLogout();

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to sign out."
            );

            setLoggingOut(false);

        }
    }


    return (
        <main>

            <header>

                <h1>Character Vault</h1>

                <p>Signed in as {auth.user?.profile.email}</p>

                <button
                    onClick={handleLogout}
                    disabled={loggingOut}
                >
                    {loggingOut ? "Signing Out..." : "Sign Out"}
                </button>

            </header>


            {error && (
                <p role="alert">{error}</p>
            )}


            {loading ? (

                <p>Loading characters...</p>

            ) : (

                <>

                    {/* Owned characters */}

                    <section>

                        <h2>My Characters</h2>

                        <Link to="/characters/new">
                            Create Character
                        </Link>

                        {!error && characters.length === 0 && (
                            <p>You haven't created any characters yet.</p>
                        )}

                        <fieldset disabled={deletingId !== null}>

                            {characters.map(character => (

                                <CharacterCard
                                    key={character.id}
                                    character={character}
                                    onDelete={handleDelete}
                                />

                            ))}

                        </fieldset>

                        {deletingId !== null && (
                            <p>Deleting character...</p>
                        )}

                    </section>


                    {/* Shared characters */}

                    <section>

                        <h2>Shared With Me</h2>

                        {!error && sharedCharacters.length === 0 && (
                            <p>No characters have been shared with you.</p>
                        )}

                        {sharedCharacters.map(character => (

                            <article
                                key={`${character.ownerId}:${character.characterId}`}
                            >

                                <h3>{character.name}</h3>

                                <Link
                                    to={`/shared/${encodeURIComponent(character.ownerId)}/${encodeURIComponent(character.characterId)}`}
                                >
                                    View Character
                                </Link>

                            </article>

                        ))}

                    </section>

                </>

            )}

        </main>
    );
}