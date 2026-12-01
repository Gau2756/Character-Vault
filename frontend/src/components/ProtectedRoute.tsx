import { useAuth } from "react-oidc-context";
import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute() {

    const auth = useAuth();

    if (auth.isLoading) {
        return <p>Authenticating...</p>;
    }

    if (auth.error) {
        return (
            <main>
                <h1>Authentication Error</h1>

                <p>{auth.error.message}</p>

                <button
                    onClick={() => void auth.signinRedirect()}
                >
                    Sign In Again
                </button>
            </main>
        );
    }

    if (!auth.isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}