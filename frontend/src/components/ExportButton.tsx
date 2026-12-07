import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";

import { api } from "../services/api";

interface ExportButtonProps {
    characterId: string;
}

type ExportStatus =
    | "IDLE"
    | "SUBMITTING"
    | "QUEUED"
    | "DONE"
    | "FAILED"
    | "TIMEOUT";

const POLL_INTERVAL = 2000;
const MAX_ATTEMPTS = 60;

export default function ExportButton({
    characterId
}: ExportButtonProps) {

    const auth = useAuth();
    const token = auth.user?.id_token;

    const [jobId, setJobId] = useState<string | null>(null);

    const [status, setStatus] =
        useState<ExportStatus>("IDLE");

    const [downloadUrl, setDownloadUrl] = useState("");

    const [error, setError] = useState("");


    // Submit a new export request

    async function handleExport() {

        if (!token || status === "SUBMITTING" || status === "QUEUED") {
            return;
        }

        setError("");
        setDownloadUrl("");
        setJobId(null);
        setStatus("SUBMITTING");

        try {

            const result = await api.exportCharacter(
                characterId,
                token
            );

            setJobId(result.jobId);
            setStatus("QUEUED");

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to request PDF export."
            );

            setStatus("FAILED");

        }
    }


    // Poll the export status endpoint

    useEffect(() => {

        if (!jobId || !token || status !== "QUEUED") {
            return;
        }

        let cancelled = false;
        let attempts = 0;

        let timeoutId: ReturnType<typeof setTimeout> | undefined;

        async function pollExport(
            currentJobId: string,
            authToken: string
        ) {

            if (cancelled) {
                return;
            }

            attempts++;

            try {

                const job = await api.getExportStatus(
                    currentJobId,
                    authToken
                );

                if (cancelled) {
                    return;
                }

                if (job.status === "DONE") {

                    if (!job.downloadUrl) {

                        setError("Export completed without a download URL.");
                        setStatus("FAILED");
                        return;

                    }

                    setDownloadUrl(job.downloadUrl);
                    setStatus("DONE");

                    return;
                }

                if (job.status === "FAILED") {

                    setError("PDF generation failed.");
                    setStatus("FAILED");

                    return;
                }

                if (attempts >= MAX_ATTEMPTS) {

                    setError(
                        "The export is taking longer than expected."
                    );

                    setStatus("TIMEOUT");

                    return;
                }

                timeoutId = setTimeout(() => {

                    void pollExport(currentJobId, authToken);

                }, POLL_INTERVAL);

            } catch (err) {

                if (!cancelled) {

                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to retrieve export status."
                    );

                    setStatus("FAILED");

                }

            }
        }

        void pollExport(jobId, token);

        return () => {

            cancelled = true;

            clearTimeout(timeoutId);

        };

    }, [jobId, token, status]);


    // Resume checking an existing job

    function handleRetryStatus() {

        if (!jobId || !token) {
            return;
        }

        setError("");
        setStatus("QUEUED");

    }


    const busy =
        status === "SUBMITTING" || status === "QUEUED";


    return (
        <div className="export-control">

            <button
                type="button"
                onClick={handleExport}
                disabled={!token || busy}
            >

                {status === "SUBMITTING"
                    ? "Requesting Export..."
                    : status === "QUEUED"
                        ? "Generating PDF..."
                        : "Export PDF"}

            </button>

            {status === "QUEUED" && (

                <p
                    className="export-status"
                    role="status"
                >
                    Your character sheet is being generated.
                </p>

            )}

            {status === "DONE" && downloadUrl && (

                <div className="export-result">

                    <p role="status">
                        Your PDF is ready.
                    </p>

                    <a
                        className="download-link"
                        href={downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Download PDF
                    </a>

                </div>

            )}

            {error && (

                <p role="alert">{error}</p>

            )}

            {jobId && (
                status === "TIMEOUT" ||
                status === "FAILED" ||
                status === "DONE"
            ) && (

                <button
                    className="export-retry"
                    type="button"
                    onClick={handleRetryStatus}
                    disabled={!token}
                >
                    Check Export Status
                </button>

            )}

        </div>
    );
}