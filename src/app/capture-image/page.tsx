import { ImageCaptureClient } from "@/components/inventory/image-capture-client";

export default function ImageCapturePage({ searchParams }: { searchParams: { session?: string }}) {
    const sessionId = searchParams.session;

    if (!sessionId) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-muted">
                <p>Session ID is missing. Please re-scan the QR code.</p>
            </div>
        );
    }

    return <ImageCaptureClient sessionId={sessionId} />;
}
