import { useState } from "react";
import { useAuth } from "react-oidc-context";
import { Navigate } from "react-router-dom";

export default function Login() {

    const auth = useAuth();

    const [error, setError] = useState("");

    async function handleLogin() {

        setError("");

        try {

            await auth.signinRedirect();

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to initiate sign in."
            );

        }
    }

    if (auth.activeNavigator === "signinRedirect") {
        return <p>Redirecting to sign in...</p>;
    }

    if (auth.isLoading) {
        return <p>Authenticating...</p>;
    }

    if (auth.isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
    <main className="login-page">

        <div className="login-panel">

            <header className="login-header">

                <h1>Character Vault</h1>

                <p>
                    Tabletop Role-Playing Character Archive
                </p>

            </header>

            <section className="login-content">

                <h2>Welcome to Character Vault</h2>

                <p>
                    Create, manage, share, and export your
                    tabletop RPG characters.
                </p>

                <hr />

                <p>
                    Sign in to access your character archive,
                    or register to create a new account.
                </p>

                {(error || auth.error) && (
                    <p role="alert">
                        {error || auth.error?.message}
                    </p>
                )}

                <button
                    onClick={handleLogin}
                    disabled={!!auth.activeNavigator}
                >
                    Sign In / Register
                </button>

            </section>

            <footer className="site-footer">

                Character Vault — Character Management System

            </footer>

        </div>

    </main>
);
}