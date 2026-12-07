import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "react-oidc-context";

import CharacterForm from "../components/CharacterForm";
import ShareDialog from "../components/ShareDialog";
import ExportButton from "../components/ExportButton";

import { defaultCharacter } from "../data/defaultCharacter";
import { api } from "../services/api";

import type {
    Character,
    CharacterInput
} from "../types/character";

export default function CharacterEditor() {

    const { id } = useParams();
    const navigate = useNavigate();
    const auth = useAuth();

    const token = auth.user?.id_token;
    const isEditing = id !== undefined;

    const [character, setCharacter] =
        useState<Character | null>(null);

    const [loading, setLoading] = useState(isEditing);
    const [error, setError] = useState("");
    const [deleting, setDeleting] = useState(false);

    // Retrieve an existing character.
    useEffect(() => {

        let cancelled = false;

        setCharacter(null);
        setError("");

        if (!id) {
            setLoading(false);
            return;
        }

        if (!token) {
            setLoading(false);
            return;
        }

        setLoading(true);

        async function loadCharacter(
            characterId: string,
            authToken: string
        ) {
            try {

                const result = await api.getCharacter(
                    characterId,
                    authToken
                );

                if (!cancelled) {
                    setCharacter(result);
                }

            } catch (err) {

                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load character."
                    );
                }

            } finally {

                if (!cancelled) {
                    setLoading(false);
                }

            }
        }

        void loadCharacter(id, token);

        return () => {
            cancelled = true;
        };

    }, [id, token]);

    // Create or update a character.
    async function handleSave(values: CharacterInput) {

        if (!token) {
            throw new Error("Not authenticated.");
        }

        if (id) {

            await api.updateCharacter(
                id,
                values,
                token
            );

        } else {

            await api.createCharacter(
                values,
                token
            );

        }

        navigate("/dashboard");
    }

    // Delete an existing character.
    async function handleDelete() {

        if (!id || !token || !character) return;

        const confirmed = window.confirm(
            `Delete ${character.name}?`
        );

        if (!confirmed) return;

        setDeleting(true);
        setError("");

        try {

            await api.deleteCharacter(id, token);

            navigate("/dashboard");

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to delete character."
            );

        } finally {

            setDeleting(false);

        }
    }

    if (auth.isLoading) {
        return <p>Authenticating...</p>;
    }

    if (!token) {
        return <p>You must sign in first.</p>;
    }

    if (loading) {
        return <p>Loading character...</p>;
    }
    

    if (isEditing && !character) {

        return (
            <main>
                <h1>Unable to Load Character</h1>

                <p>{error || "Character not found."}</p>

                <button
                    onClick={() => navigate("/dashboard")}
                >
                    Back to Dashboard
                </button>
            </main>
        );
    }

    return (
    <main className="character-editor">

        <button
            className="back-button"
            onClick={() => navigate("/dashboard")}
        >
            &lt; Back to Dashboard
        </button>

        <header className="editor-heading">

            <h1>
                {character
                    ? character.name
                    : "Create Character"}
            </h1>

            <p>
                {character
                    ? "Edit Character Sheet"
                    : "New Character Sheet"}
            </p>

        </header>

        {error && (
            <p role="alert">{error}</p>
        )}

        {isEditing && character && (

            <fieldset
                className="editor-toolbar"
                disabled={deleting}
            >

                <ShareDialog
                    key={`share-${character.id}`}
                    characterId={character.id}
                    characterName={character.name}
                />

                <ExportButton
                    key={`export-${character.id}`}
                    characterId={character.id}
                />

                <button
                    className="editor-delete"
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                >
                    {deleting
                        ? "Deleting..."
                        : "Delete Character"}
                </button>

            </fieldset>

        )}

        <fieldset
            className="editor-form-container"
            disabled={deleting}
        >

            <CharacterForm
                key={id ?? "new"}
                initialValues={
                    character ?? defaultCharacter
                }
                onSubmit={handleSave}
                onCancel={() => navigate("/dashboard")}
            />

        </fieldset>

    </main>
);
}