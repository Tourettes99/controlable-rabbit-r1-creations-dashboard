
import { useState, useEffect } from 'react';
import { Cloud, Loader2, CheckCircle } from 'lucide-react';

interface NetlifyManagerProps {
    appId: string | null;
    onDeploySuccess: (url: string) => void;
}

export function NetlifyManager({ appId, onDeploySuccess }: NetlifyManagerProps) {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [isDeploying, setIsDeploying] = useState(false);
    const [deployUrl, setDeployUrl] = useState<string | null>(null);
    const [statusText, setStatusText] = useState('');

    useEffect(() => {
        checkStatus();
    }, []);

    const checkStatus = async () => {
        try {
            const res = await fetch('http://localhost:3001/api/netlify/status');
            const data = await res.json();
            setIsLoggedIn(data.loggedIn);
        } catch (e) {
            console.error("Netlify status check failed", e);
        }
    };

    const handleLogin = async () => {
        try {
            await fetch('http://localhost:3001/api/netlify/login', { method: 'POST' });
            alert("A browser window should open. Please log in to Netlify, then verify status here.");
            // Poll for status
            setTimeout(checkStatus, 5000);
        } catch (e) {
            alert("Failed to trigger login");
        }
    };

    const handleDeploy = async () => {
        if (!appId) return;
        setIsDeploying(true);
        setStatusText("Creating Site...");

        try {
            const res = await fetch('http://localhost:3001/api/netlify/deploy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ appId })
            });
            const data = await res.json();

            if (data.success) {
                setDeployUrl(data.url);
                onDeploySuccess(data.url);
                setStatusText("Deployed!");
            } else {
                setStatusText("Failed");
                alert("Deployment failed: " + (data.error || "Unknown error"));
            }
        } catch (e) {
            console.error(e);
            setStatusText("Error");
            alert("System error during deploy");
        } finally {
            setIsDeploying(false);
        }
    };

    if (!isLoggedIn) {
        return (
            <button
                onClick={handleLogin}
                className="glass-button bg-[#00ad9f] text-black hover:bg-white flex items-center gap-2 px-3 py-1.5 text-xs font-bold"
            >
                <Cloud size={14} /> CONNECT NETLIFY
            </button>
        );
    }

    if (deployUrl) {
        return (
            <div className="flex items-center gap-2">
                <a href={deployUrl} target="_blank" className="glass-button bg-green-500 text-black hover:bg-white flex items-center gap-2 px-3 py-1.5 text-xs font-bold">
                    <CheckCircle size={14} /> ONLINE
                </a>
            </div>
        );
    }

    return (
        <button
            onClick={handleDeploy}
            disabled={!appId || isDeploying}
            className={`glass-button flex items-center gap-2 px-3 py-1.5 text-xs font-bold ${isDeploying ? 'bg-gray-500 cursor-wait' : 'bg-[#00ad9f] text-black hover:bg-white'}`}
        >
            {isDeploying ? <Loader2 size={14} className="animate-spin" /> : <Cloud size={14} />}
            {isDeploying ? (statusText || 'DEPLOYING...') : 'DEPLOY TO NETLIFY'}
        </button>
    );
}
