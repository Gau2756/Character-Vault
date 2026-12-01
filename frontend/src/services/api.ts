import type {
    Character,
    CharacterInput,
    SharedCharacter,
    ExportJob
} from "../types/character";

const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

export class ApiError extends Error {

    readonly status: number;

    constructor(status: number, message: string) {
        super(message);

        this.name = "ApiError";
        this.status = status;
    }
}

async function request<T>(
    path: string,
    token?: string,
    options: RequestInit = {}
): Promise<T> {

    if (!API_URL) {
        throw new Error("VITE_API_URL is not configured.");
    }

    const headers = new Headers(options.headers);

    if (options.body) {
        headers.set("Content-Type", "application/json");
    }

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers
    });

    if (!response.ok) {

        let message = `API request failed: ${response.status}`;

        try {
            const body = await response.json();

            message = body.message ?? body.error ?? message;

        } catch {
            // Use the default message if the response is not JSON.
        }

        throw new ApiError(response.status, message);
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return await response.json() as T;
}

export const api = {

    // Health check

    health: () =>
        request<unknown>("/health"),


    // Character CRUD

    getCharacters: (token: string) =>
        request<Character[]>(
            "/characters",
            token
        ),

    getCharacter: (id: string, token: string) =>
        request<Character>(
            `/characters/${encodeURIComponent(id)}`,
            token
        ),

    createCharacter: (
        character: CharacterInput,
        token: string
    ) =>
        request<Character>(
            "/characters",
            token,
            {
                method: "POST",
                body: JSON.stringify(character)
            }
        ),

    updateCharacter: (
        id: string,
        character: CharacterInput,
        token: string
    ) =>
        request<Character>(
            `/characters/${encodeURIComponent(id)}`,
            token,
            {
                method: "PUT",
                body: JSON.stringify(character)
            }
        ),

    deleteCharacter: (
        id: string,
        token: string
    ) =>
        request<void>(
            `/characters/${encodeURIComponent(id)}`,
            token,
            {
                method: "DELETE"
            }
        ),


    // Sharing

    getShares: (
        id: string,
        token: string
    ) =>
        request<Share[]>(
            `/characters/${encodeURIComponent(id)}/shares`,
            token
        ),

    shareCharacter: (
        id: string,
        email: string,
        token: string
    ) =>
        request<unknown>(
            `/characters/${encodeURIComponent(id)}/shares`,
            token,
            {
                method: "POST",
                body: JSON.stringify({
                    email: email.trim().toLowerCase()
                })
            }
        ),

    revokeShare: (
        id: string,
        email: string,
        token: string
    ) =>
        request<void>(
            `/characters/${encodeURIComponent(id)}/shares/${encodeURIComponent(email.trim().toLowerCase())}`,
            token,
            {
                method: "DELETE"
            }
        ),


    // Characters shared with the current user

    getSharedCharacters: (token: string) =>
        request<SharedCharacter[]>(
            "/shared",
            token
        ),

    getSharedCharacter: (
        ownerId: string,
        id: string,
        token: string
    ) =>
        request<Character>(
            `/shared/${encodeURIComponent(ownerId)}/${encodeURIComponent(id)}`,
            token
        ),


    // PDF exports

    exportCharacter: (
        id: string,
        token: string
    ) =>
        request<{ jobId: string }>(
            `/characters/${encodeURIComponent(id)}/exports`,
            token,
            {
                method: "POST"
            }
        ),

    getExportStatus: (
        jobId: string,
        token: string
    ) =>
        request<ExportJob>(
            `/exports/${encodeURIComponent(jobId)}`,
            token
        )
};

export interface Share {
    email: string;
}