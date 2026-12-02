import type { AuthProviderProps } from "react-oidc-context";
import { WebStorageStateStore } from "oidc-client-ts";

const REGION = import.meta.env.VITE_AWS_REGION;
const USER_POOL_ID = import.meta.env.VITE_COGNITO_USER_POOL_ID;
const CLIENT_ID = import.meta.env.VITE_COGNITO_CLIENT_ID;

const rawDomain = import.meta.env.VITE_COGNITO_DOMAIN
    ?.replace(/\/+$/, "");

const COGNITO_DOMAIN = rawDomain
    ? rawDomain.startsWith("https://")
        ? rawDomain
        : `https://${rawDomain}`
    : undefined;
    
const APP_URL = `${window.location.origin}/`;

export const authConfig: AuthProviderProps = {

    authority:
        `https://cognito-idp.${REGION}.amazonaws.com/${USER_POOL_ID}`,

    client_id: CLIENT_ID,

    redirect_uri: APP_URL,

    response_type: "code",

    scope: "openid email profile",

    automaticSilentRenew: true,

    userStore: new WebStorageStateStore({
        store: window.sessionStorage
    }),

    onSigninCallback: () => {

        window.history.replaceState(
            {},
            document.title,
            "/#/dashboard"
        );

    }
};

export function redirectToCognitoLogout(): void {

    if (!COGNITO_DOMAIN || !CLIENT_ID) {
        throw new Error("Cognito is not configured.");
    }

    const params = new URLSearchParams({
        client_id: CLIENT_ID,
        logout_uri: APP_URL
    });

    window.location.assign(
        `${COGNITO_DOMAIN}/logout?${params.toString()}`
    );
}