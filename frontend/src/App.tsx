import {
    HashRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import CharacterEditor from "./pages/CharacterEditor";
import SharedCharacter from "./pages/SharedCharacter";

import "./App.css";

export default function App() {

    return (
        <HashRouter>

            <Routes>

                {/* Public routes */}

                <Route
                    path="/"
                    element={<Login />}
                />

                {/* Protected routes */}

                <Route element={<ProtectedRoute />}>

                    <Route element={<AppLayout />}>

                        <Route
                            path="/dashboard"
                            element={<Dashboard />}
                        />

                        <Route
                            path="/characters/new"
                            element={<CharacterEditor />}
                        />

                        <Route
                            path="/characters/:id"
                            element={<CharacterEditor />}
                        />

                        <Route
                            path="/shared/:ownerId/:id"
                            element={<SharedCharacter />}
                        />

                    </Route>

                </Route>

                {/* Invalid routes */}

                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>

        </HashRouter>
    );
}