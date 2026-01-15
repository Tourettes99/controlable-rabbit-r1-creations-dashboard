// Mock Rabbit OS SDK for Web Preview
if (typeof creations === 'undefined') {
    console.log("Initializing Rabbit OS Mock SDK...");
    window.creations = {
        data: {
            request: async (options) => {
                console.log("[Mock SDK] Proxying request:", options.url);
                try {
                    const response = await fetch(options.url, {
                        method: options.method || 'GET',
                        headers: options.headers
                    });

                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }

                    const contentType = response.headers.get("content-type");
                    if (contentType && contentType.includes("application/json")) {
                        return await response.json();
                    } else {
                        return await response.text();
                    }
                } catch (e) {
                    console.error("[Mock SDK] Request Failed:", e);
                    // Return a safe error object that matches expected structure if possible, or rethrow
                    throw e;
                }
            }
        }
    };
}
