import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "react-oidc-context";

import { api, ApiError } from "../services/api";
import type { Share } from "../services/api";

interface ShareDialogProps {
    characterId: string;
    characterName: string;
}

export default function ShareDialog({
    characterId,
    characterName
}: ShareDialogProps) {

    const auth = useAuth();
    const token = auth.user?.id_token;

    const dialogRef = useRef<HTMLDialogElement>(null);

    const [isOpen, setIsOpen] = useState(false);
    const [shares, setShares] = useState<Share[]>([]);
    const [email, setEmail] = useState("");

    const [loading, setLoading] = useState(false);
    const [sharing, setSharing] = useState(false);
    const [revokingEmail, setRevokingEmail] =
        useState<string | null>(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");


    // Retrieve existing shares when the dialog opens

    useEffect(() => {

        if (!isOpen || !token) {
            return;
        }

        let cancelled = false;

        async function loadShares(authToken: string) {

            setLoading(true);
            setError("");

            try {

                const result = await api.getShares(
                    characterId,
                    authToken
                );

                if (!cancelled) {
                    setShares(result);
                }

            } catch (err) {

                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load shares."
                    );
                }

            } finally {

                if (!cancelled) {
                    setLoading(false);
                }

            }
        }

        void loadShares(token);

        return () => {
            cancelled = true;
        };

    }, [isOpen, characterId, token]);


    // Open the dialog

    function openDialog() {

        setEmail("");
        setError("");
        setSuccess("");
        setShares([]);

        dialogRef.current?.showModal();

        setIsOpen(true);
    }


    // Close the dialog

    function closeDialog() {

        dialogRef.current?.close();
        setIsOpen(false);
    }


    // Share character with another user

    async function handleShare(event: FormEvent<HTMLFormElement>) {

        event.preventDefault();

        if (!token || sharing || revokingEmail !== null) {
            return;
        }

        const recipient = email.trim().toLowerCase();

        setError("");
        setSuccess("");

        if (!recipient) {
            setError("Enter an email address.");
            return;
        }

        if (recipient === auth.user?.profile.email?.toLowerCase()) {
            setError("You cannot share a character with yourself.");
            return;
        }

        setSharing(true);

        try {

            await api.shareCharacter(
                characterId,
                recipient,
                token
            );

            setEmail("");
            setSuccess(`Character shared with ${recipient}.`);

            try {

                const updatedShares = await api.getShares(
                    characterId,
                    token
                );

                setShares(updatedShares);

            } catch {

                setError(
                    "Character shared, but the recipient list could not be refreshed."
                );

            }

        } catch (err) {

            if (err instanceof ApiError && err.status === 409) {

                setError("This character is already shared with that user.");

            } else {

                setError(
                    err instanceof Error
                        ? err.message
                        : "Failed to share character."
                );

            }

        } finally {

            setSharing(false);

        }
    }


    // Revoke an existing share

    async function handleRevoke(recipient: string) {

        if (!token || sharing || revokingEmail !== null) {
            return;
        }

        if (!window.confirm(`Revoke access for ${recipient}?`)) {
            return;
        }

        setRevokingEmail(recipient);
        setError("");
        setSuccess("");

        try {

            await api.revokeShare(
                characterId,
                recipient,
                token
            );

            setShares(previous =>
                previous.filter(share => share.email !== recipient)
            );

            setSuccess(`Access revoked for ${recipient}.`);

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to revoke access."
            );

        } finally {

            setRevokingEmail(null);

        }
    }


    const busy = sharing || revokingEmail !== null;


    return (
        <>

            <button
                type="button"
                onClick={openDialog}
                disabled={!token}
            >
                Share Character
            </button>


            <dialog
                className="share-dialog"
                ref={dialogRef}
                aria-labelledby="share-dialog-title"
                onClose={() => setIsOpen(false)}
                onCancel={event => {
                    if (busy) {
                        event.preventDefault();
                    }
                }}
            >

                <h2 id="share-dialog-title">
                    Share {characterName}
                </h2>

                <p>
                    Shared users can view this character,
                    but cannot edit or delete it.
                </p>


                {/* Share with a new recipient */}

                <form
                    className="share-form"
                    onSubmit={handleShare}
                >

                    <label htmlFor="share-email">
                        Email address
                    </label>

                    <input
                        id="share-email"
                        type="email"
                        value={email}
                        onChange={event => setEmail(event.target.value)}
                        placeholder="player@example.com"
                        required
                        disabled={busy || loading}
                    />

                    <button
                        type="submit"
                        disabled={busy || loading || !email.trim()}
                    >
                        {sharing ? "Sharing..." : "Share"}
                    </button>

                </form>


                {/* Feedback messages */}

                {error && (
                    <p role="alert">{error}</p>
                )}

                {success && (
                    <p role="status">{success}</p>
                )}


                {/* Existing recipients */}

                <section className="share-recipients">

                    <h3>People With Access</h3>

                    {loading ? (

                        <p>Loading recipients...</p>

                    ) : (

                        <>

                            {!error && shares.length === 0 && (
                                <p>
                                    This character has not been
                                    shared with anyone.
                                </p>
                            )}

                            <ul className="recipient-list">

                                {shares.map(share => (

                                    <li key={share.email}>

                                        <div className="recipient-info">

                                            <strong>{share.email}</strong>

                                            <small>Read only</small>

                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                void handleRevoke(share.email)
                                            }
                                            disabled={busy}
                                        >
                                            {revokingEmail === share.email
                                                ? "Revoking..."
                                                : "Revoke Access"}
                                        </button>

                                    </li>

                                ))}

                            </ul>

                        </>

                    )}

                </section>


                <footer className="dialog-actions">

                    <button
                        type="button"
                        onClick={closeDialog}
                        disabled={busy}
                    >
                        Close
                    </button>

                </footer>

            </dialog>

        </>
    );
}