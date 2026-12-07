import { useState } from "react";
import { useAuth } from "react-oidc-context";
import { Link } from "react-router-dom";

import { redirectToCognitoLogout } from "../services/auth";

export default function Navbar() {

    const auth = useAuth();

    const [loggingOut, setLoggingOut] = useState(false);
    const [error, setError] = useState("");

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
        <header className="site-header">

            <div className="site-brand">

                <h1>Character Vault</h1>

                <p>
                    Tabletop Role-Playing Character Archive
                </p>

            </div>

            <nav className="navbar">

                <div className="nav-links">

                    <Link to="/dashboard">
                        Dashboard
                    </Link>

                    <span>|</span>

                    <Link to="/characters/new">
                        Create Character
                    </Link>

                </div>

                <button
                    onClick={handleLogout}
                    disabled={loggingOut}
                >
                    {loggingOut ? "Signing Out..." : "Sign Out"}
                </button>

            </nav>

            <div className="user-bar">
                Signed in as {auth.user?.profile.email}
            </div>

            {error && (
                <p role="alert">{error}</p>
            )}

        </header>
    );
}