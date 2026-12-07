import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider } from "react-oidc-context";

import { authConfig } from "./services/auth";
import App from "./App";

import "./index.css";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <AuthProvider {...authConfig}>
            <App />
        </AuthProvider>
    </StrictMode>
);