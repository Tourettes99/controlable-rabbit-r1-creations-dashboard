import React, { useEffect, useRef } from 'react';
import QRCodeStyling from 'qr-code-styling';

interface QRCodeGeneratorProps {
    data: {
        title: string;
        url: string;
        description: string;
        iconUrl?: string;
        themeColor?: string;
    };
    onClose: () => void;
}

export const QRCodeGenerator: React.FC<QRCodeGeneratorProps> = ({ data, onClose }) => {
    const qrRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!qrRef.current) return;

        // 1. Encode Data into JSON string
        const jsonString = JSON.stringify(data);

        // Note: The SDK example encodes data directly into the QR code as a JSON string.
        // Base64 encoding is used for share URLs, which we aren't generating here.
        const qrContent = jsonString;

        const qrCode = new QRCodeStyling({
            width: 300,
            height: 300,
            type: "canvas",
            data: qrContent,
            margin: 10,
            qrOptions: {
                typeNumber: 0,
                mode: "Byte",
                errorCorrectionLevel: "L"
            },
            imageOptions: {
                hideBackgroundDots: true,
                imageSize: 0.4,
                margin: 20,
                crossOrigin: "anonymous"
            },
            dotsOptions: {
                color: "#ff6d00", // Orange
                type: "rounded"
            },
            backgroundOptions: {
                color: "#1c1b1f" // Dark Grey Surface
            },
            cornersSquareOptions: {
                color: "#ff6d00", // Orange
                type: "extra-rounded"
            },
            cornersDotOptions: {
                color: "#ff6d00", // Orange
                type: "dot"
            }
        });

        qrRef.current.innerHTML = '';
        qrCode.append(qrRef.current);

    }, [data]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-[#1c1b1f] border border-[#ff6d00] rounded-2xl p-6 shadow-2xl max-w-sm w-full flex flex-col items-center gap-6">
                <div className="text-center">
                    <h3 className="text-xl font-bold text-white mb-1">Scan to Load</h3>
                    <p className="text-[#cac4d0] text-sm">Point your R1 device at this code</p>
                </div>

                <div ref={qrRef} className="rounded-xl overflow-hidden border border-white/10" />

                <button
                    onClick={onClose}
                    className="w-full py-3 bg-[#2b2b2b] hover:bg-[#3d3d3d] text-white rounded-xl font-mono font-bold transition-colors border border-white/5"
                >
                    CLOSE
                </button>
            </div>
        </div>
    );
};
