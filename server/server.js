const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
const PORT = 3001;
const os = require('os');

function getLocalIpAddress() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            // Skip internal and non-IPv4 addresses
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

const LOCAL_IP = getLocalIpAddress();
console.log(`[System] Local IP detected: ${LOCAL_IP}`);

// Middleware
app.use(cors());
app.use(express.json());

// Expose Config (IP) to Frontend
app.get('/api/config', (req, res) => {
    res.json({
        ip: LOCAL_IP,
        port: PORT
    });
});


// Paths
const SDK_PATH = path.join(__dirname, '..', 'creations-sdk-main', 'creations-sdk-main');
const GENERATED_APPS_PATH = path.join(__dirname, '..', 'generated-apps');
const KNOWLEDGE_BASE_PATH = path.join(__dirname, 'knowledge_base');

// Ensure generated apps folder exists
(async () => {
    try {
        await fs.mkdir(GENERATED_APPS_PATH, { recursive: true });
        console.log('Ensured generated apps folder.');
    } catch (e) {
        console.error('Error creating apps folder:', e);
    }

    try {
        await fs.mkdir(KNOWLEDGE_BASE_PATH, { recursive: true });
        console.log('Ensured knowledge base folder.');
    } catch (e) {
        console.error('Error creating knowledge base folder:', e);
    }
})();

// Gemini Setup
// NOTE: User needs to provide GEMINI_API_KEY in .env
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'YOUR_API_KEY_HERE');

// Helper to dynamically get the latest Flash model
async function getLatestFlashModel() {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error("No API Key found");

        // Use standard fetch to list models since SDK support varies
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        const data = await response.json();

        if (!data.models) return "gemini-1.5-flash"; // Fallback

        // Filter for valid flash models that support generateContent
        const flashModels = data.models
            .filter(m => m.name.toLowerCase().includes("flash") && m.supportedGenerationMethods.includes("generateContent"))
            .map(m => m.name.replace("models/", ""));

        // Sort to get the "latest" (usually last in list or verify version)
        // We prefer 'latest' alias if it exists, otherwise the newest version string
        const latestAlias = flashModels.find(m => m.includes("latest"));
        if (latestAlias) return latestAlias;

        // If no "latest" alias, simply pick the last one assuming standard version sort usually works or just pick the 1.5 fallback
        // Current logical fallback is the first one found or specifically 1.5-flash if available
        // But user wants "newest". Let's sort simply.
        flashModels.sort(); // Lexicographical sort might put 1.5 before 2.0, so effective enough for major versions

        console.log("Available Flash Models:", flashModels);
        const selected = flashModels[flashModels.length - 1]; // Pick last one
        return selected || "gemini-1.5-flash";

    } catch (e) {
        console.error("Error fetching latest model:", e);
        return "gemini-1.5-flash-latest"; // Safe fallback
    }
}

// Initial placeholder, will be resolved inside request or stored
let currentModelName = "gemini-1.5-flash-latest";
getLatestFlashModel().then(m => {
    console.log(`[System] Selected AI Model: ${m}`);
    currentModelName = m;
});

// Helper: Copy directory recursively
async function copyDir(src, dest) {
    await fs.mkdir(dest, { recursive: true });
    let entries = await fs.readdir(src, { withFileTypes: true });

    for (let entry of entries) {
        let srcPath = path.join(src, entry.name);
        let destPath = path.join(dest, entry.name);

        if (entry.isDirectory()) {
            await copyDir(srcPath, destPath);
        } else {
            await fs.copyFile(srcPath, destPath);
        }
    }
}

// 1. GENERATE APP ENDPOINT
app.post('/api/generate', async (req, res) => {
    // prompt, vibe params... AND optional appId for editing, AND knowledgeDocs
    const { prompt, complexity, chaos, creativity, uiDensity, animationSpeed, colorPop, advancementLevel, appId: existingAppId, knowledgeDocs } = req.body;

    try {
        let appId, appPath;

        // EDIT MODE: Use existing app
        if (existingAppId) {
            console.log(`[EDIT MODE] Refining app: ${existingAppId}`);
            appId = existingAppId;
            appPath = path.join(GENERATED_APPS_PATH, appId);

            // Ensure app exists
            try {
                await fs.access(appPath);
            } catch (e) {
                return res.status(404).json({ error: "App not found for editing" });
            }
            // Skip template copy - we want to edit in place
        }
        // CREATE MODE: New app
        else {
            appId = `app-${Date.now()}`;
            appPath = path.join(GENERATED_APPS_PATH, appId);
            console.log(`[CREATE MODE] Generating new app: ${appId}`);

            // Create app directory
            await fs.mkdir(appPath, { recursive: true });

            // Step 1: Copy template
            const templatePath = path.join(SDK_PATH, 'plugin-demo'); // Assuming plugin-demo is the web template
            // Check if template exists, if not fall back or error
            try {
                await fs.access(templatePath);
            } catch (e) {
                console.error("Template not found at", templatePath);
                return res.status(500).json({ error: "SDK Template not found. Please ensure paths are correct." });
            }
            await copyDir(templatePath, appPath);
        }

        // Step 2: Read key files to provide context (Important for both modes, but especially Edit)
        const indexHtmlPath = path.join(appPath, 'index.html');
        const styleCssPath = path.join(appPath, 'css', 'style.css');
        const scriptJsPath = path.join(appPath, 'js', 'script.js');

        let indexHtml = '';
        let styleCss = '';
        let scriptJs = '';

        try { indexHtml = await fs.readFile(indexHtmlPath, 'utf-8'); } catch (e) { console.warn("Could not read index.html"); }
        try { styleCss = await fs.readFile(styleCssPath, 'utf-8'); } catch (e) { console.warn("Could not read css/style.css"); }
        try { scriptJs = await fs.readFile(scriptJsPath, 'utf-8'); } catch (e) { console.warn("Could not read js/script.js"); }

        // Step 3: Construct Prompt for Gemini
        let knowledgeContext = '';
        if (knowledgeDocs && Array.isArray(knowledgeDocs) && knowledgeDocs.length > 0) {
            knowledgeContext = `
            KNOWLEDGE BASE (Use these documents as reference):
            ${knowledgeDocs.map(doc => `--- DOCUMENT: ${doc.name} ---\n${doc.content}\n--- END DOCUMENT ---\n`).join('\n')}
            `;
        }

        const systemInstruction = `
        You are an expert web developer ${existingAppId ? 'UPDATING' : 'CREATING'} an app for the Rabbit R1 device.
        ${existingAppId ? 'YOUR TASK IS TO MODIFY THE EXISTING CODE TO MATCH THE USER REQUEST.' : 'You have access to the \'creations-sdk\' which is implicitly loaded in the environment.'}
        
        ${knowledgeContext}

        USER GOAL: "${prompt}"
        
        VIBE PARAMETERS:
        - Complexity: ${complexity}%
        - Chaos: ${chaos}%
        - Creativity: ${creativity}%
        - UI Density: ${uiDensity}%
        - Animation Speed: ${animationSpeed}%
        - Color Pop: ${colorPop}%
        - Advancement Level: ${advancementLevel}
        
        CURRENT CODE:
        
        INDEX.HTML:
        ${indexHtml ? indexHtml.slice(0, 5000) : '(Empty)'}
        
        STYLE.CSS:
        ${styleCss ? styleCss.slice(0, 5000) : '(Empty)'}
        
        SCRIPT.JS:
        ${scriptJs ? scriptJs.slice(0, 5000) : '(Empty)'}
        
        INSTRUCTIONS:
        1. Return the full modified content for 'index.html', 'css/style.css', and 'js/script.js'.
        2. ${existingAppId ? 'Respect existing logic unless asked to change.' : 'Apply the "Vibe Parameters" to the design.'}
           - If Chaos is high, use asymmetric layouts and wild animations.
           - If Color Pop is high, use more vibrant variables.
        3. Keep the app functional.
        
        OUTPUT FORMAT:
        Return a JSON object with keys: "index.html", "style.css", "script.js".
        DO NOT include markdown fencing.
        `;

        // Step 4: Call Gemini
        // Re-initialize model with the latest detected name to ensure freshness or correctness
        const dynamicModel = genAI.getGenerativeModel({ model: currentModelName });
        const result = await dynamicModel.generateContent(systemInstruction);
        const response = await result.response;
        let text = response.text();

        // Helper to clean and extract JSON
        const cleanAndParseJSON = (str) => {
            try {
                // 1. Remove markdown code blocks
                let cleaned = str.replace(/```json/g, '').replace(/```/g, '');

                // 2. Find first '{' and last '}'
                const firstOpen = cleaned.indexOf('{');
                const lastClose = cleaned.lastIndexOf('}');

                if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
                    cleaned = cleaned.substring(firstOpen, lastClose + 1);
                    return JSON.parse(cleaned);
                }

                // 3. Fallback: try parsing the whole string if braces missing (rare)
                return JSON.parse(cleaned);
            } catch (e) {
                return null;
            }
        };

        const generatedCode = cleanAndParseJSON(text);

        if (!generatedCode) {
            console.error("FAILED TO PARSE JSON. RAW RESPONSE:", text);
            return res.status(500).json({ error: "AI response was not valid JSON. Check server logs for raw output." });
        }

        // Step 5: Write changes to files
        // Step 5: Write changes to files
        if (generatedCode["index.html"]) {
            await fs.writeFile(path.join(appPath, 'index.html'), generatedCode["index.html"]);
        }

        // Handle CSS (permissive keys: style.css, styles.css, css/style.css)
        const cssContent = generatedCode["style.css"] || generatedCode["styles.css"] || generatedCode["css/style.css"] || generatedCode["css/styles.css"];
        if (cssContent) {
            const cssDir = path.join(appPath, 'css');
            try { await fs.access(cssDir); } catch { await fs.mkdir(cssDir, { recursive: true }); }

            // Write to BOTH singular and plural to ensure HTML links work regardless of AI choice
            await fs.writeFile(path.join(cssDir, 'style.css'), cssContent);
            await fs.writeFile(path.join(cssDir, 'styles.css'), cssContent);
        }

        // Handle JS (permissive keys: script.js, app.js, js/script.js)
        const jsContent = generatedCode["script.js"] || generatedCode["app.js"] || generatedCode["js/script.js"] || generatedCode["js/app.js"];
        if (jsContent) {
            const jsDir = path.join(appPath, 'js');
            try { await fs.access(jsDir); } catch { await fs.mkdir(jsDir, { recursive: true }); }

            // Write to BOTH singular and plural
            await fs.writeFile(path.join(jsDir, 'script.js'), jsContent);
            await fs.writeFile(path.join(jsDir, 'app.js'), jsContent);
        }

        res.json({ success: true, appId });

    } catch (error) {
        console.error("Generation failed:", error);
        res.status(500).json({ error: error.message });
    }
});

// 2. GET APP CODE ENDPOINT
app.get('/api/app/:id/code', async (req, res) => {
    try {
        const appId = req.params.id;
        const appPath = path.join(GENERATED_APPS_PATH, appId);

        const indexHtmlPath = path.join(appPath, 'index.html');
        const styleCssPath = path.join(appPath, 'css', 'style.css');
        const scriptJsPath = path.join(appPath, 'js', 'script.js');

        let html = '';
        let css = '';
        let js = '';

        try { html = await fs.readFile(indexHtmlPath, 'utf-8'); } catch (e) { html = '<!-- File not found -->'; }
        try { css = await fs.readFile(styleCssPath, 'utf-8'); } catch (e) { css = '/* File not found */'; }
        try { js = await fs.readFile(scriptJsPath, 'utf-8'); } catch (e) { js = '// File not found'; }

        res.json({ html, css, js });
    } catch (e) {
        console.error("Failed to fetch app code:", e);
        res.status(500).json({ error: "Failed to read files" });
    }
});

// 3. GET LIST OF APPS
app.get('/api/apps', async (req, res) => {
    try {
        const apps = await fs.readdir(GENERATED_APPS_PATH);
        const appStats = await Promise.all(apps.map(async (appId) => {
            const appPath = path.join(GENERATED_APPS_PATH, appId);
            const stats = await fs.stat(appPath);
            return { appId, mtime: stats.mtimeMs };
        }));

        // Sort by newest first
        appStats.sort((a, b) => b.mtime - a.mtime);

        res.json({ apps: appStats });
    } catch (e) {
        console.error("Failed to list apps:", e);
        res.status(500).json({ error: "Failed to list apps" });
    }
});

// 4. KNOWLEDGE BASE ENDPOINTS
// GET LIST
app.get('/api/knowledge', async (req, res) => {
    try {
        const folders = await fs.readdir(KNOWLEDGE_BASE_PATH);
        const docs = [];

        for (const folder of folders) {
            const folderPath = path.join(KNOWLEDGE_BASE_PATH, folder);
            const stats = await fs.stat(folderPath);
            if (!stats.isDirectory()) continue;

            // Simple storage: assume 1 file per folder matched to the folder name or just read directory
            const files = await fs.readdir(folderPath);
            if (files.length > 0) {
                const filename = files[0];
                const content = await fs.readFile(path.join(folderPath, filename), 'utf-8');
                // Infer type or store metadata. For now, basic inference or passed in name.
                // We'll trust the filename is the name.
                docs.push({ name: folder, content, type: filename.startsWith('http') ? 'url' : 'file', filename });
            }
        }
        res.json({ docs });
    } catch (e) {
        console.error("Failed to list knowledge:", e);
        res.status(500).json({ error: "Failed to list knowledge" });
    }
});

// ADD DOC
app.post('/api/knowledge/add', async (req, res) => {
    try {
        const { name, content, type } = req.body;
        if (!name || !content) return res.status(400).json({ error: "Name and content required" });

        // Sanitize folder name
        const safeName = name.replace(/[^a-zA-Z0-9\-\._]/g, '_');
        const folderPath = path.join(KNOWLEDGE_BASE_PATH, safeName);

        await fs.mkdir(folderPath, { recursive: true });

        // Write file. IF it's a URL type, maybe save as .txt or .url.md? 
        // Let's just save as a file with the name.
        const filename = name.replace(/[^a-zA-Z0-9\-\._@]/g, '') + '.txt'; // Force .txt for safety/simplicity
        await fs.writeFile(path.join(folderPath, filename), content);

        console.log(`[Knowledge] Saved: ${safeName}`);
        res.json({ success: true, name: safeName });
    } catch (e) {
        console.error("Failed to save doc:", e);
        res.status(500).json({ error: "Failed to save doc" });
    }
});

// DELETE DOC
app.post('/api/knowledge/delete', async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) return res.status(400).json({ error: "Name required" });

        // We assume the client sends back the 'safeName' we sent them in the GET list (which is the folder name)
        // Or if they send the display name, we might need to sanitize again. 
        // Ideally the GET returns the ID (folder name) and Display Name. 
        // For this iteration, let's assume Name IS the ID.

        const folderPath = path.join(KNOWLEDGE_BASE_PATH, name);

        // Check existence to avoid deleting random paths
        try {
            await fs.access(folderPath);
        } catch {
            return res.status(404).json({ error: "Doc not found" });
        }

        await fs.rm(folderPath, { recursive: true, force: true });
        console.log(`[Knowledge] Deleted: ${name}`);
        res.json({ success: true });
    } catch (e) {
        console.error("Failed to delete doc:", e);
        res.status(500).json({ error: "Failed to delete doc" });
    }
});

// 5. NETLIFY INTEGRATION
const { exec } = require('child_process');

// Helper to run shell commands
const runCommand = (command) => {
    return new Promise((resolve, reject) => {
        exec(command, { cwd: __dirname }, (error, stdout, stderr) => {
            if (error) {
                console.warn(`Command warning/error: ${error.message}`);
                // Don't reject immediately, sometimes stderr is just warnings
            }
            resolve({ stdout, stderr, error });
        });
    });
};

// CHECK STATUS
app.get('/api/netlify/status', async (req, res) => {
    try {
        // 'netlify status' fails if not linked to a site. 
        // We use 'netlify api getCurrentUser' to check if we are simply logged in.
        const { stdout, error } = await runCommand('npx netlify api getCurrentUser');

        if (error && !stdout) {
            // If valid error and no stdout, assume not logged in (or CLI not installed/auth missing)
            return res.json({ loggedIn: false });
        }

        try {
            const user = JSON.parse(stdout);
            // API returns user object if success
            if (user && user.id) {
                res.json({ loggedIn: true, user });
            } else {
                res.json({ loggedIn: false });
            }
        } catch (e) {
            console.warn("Failed to parse Netlify user:", e);
            res.json({ loggedIn: false });
        }
    } catch (e) {
        console.error("Netlify status error:", e);
        // Return 200 with false to avoid UI blowing up
        res.json({ loggedIn: false, error: e.message });
    }
});

// LOGIN
app.post('/api/netlify/login', async (req, res) => {
    try {
        // This attempts to open a browser on the host
        // We run it without awaiting the full completion because it blocks until login is done?
        // Actually 'netlify login' blocks. We might want to spawn it.
        // For simplicity in this demo, let's try just running it.
        // NOTE: This will open the browser on the SERVER machine (User's PC).
        exec('npx netlify login', { cwd: __dirname });
        res.json({ success: true, message: "Browser should open for login" });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Helper to parse CLI JSON output which might be dirty
const parseNetlifyJSON = (str) => {
    try {
        if (!str) return null;
        // Find the JSON object
        const firstOpen = str.indexOf('{');
        const lastClose = str.lastIndexOf('}');
        if (firstOpen !== -1 && lastClose !== -1) {
            const jsonStr = str.substring(firstOpen, lastClose + 1);
            return JSON.parse(jsonStr);
        }
        return JSON.parse(str);
    } catch (e) {
        return null;
    }
};

// DEPLOY
app.post('/api/netlify/deploy', async (req, res) => {
    const { appId } = req.body;
    if (!appId) return res.status(400).json({ error: "No appId provided" });

    const appPath = path.join(GENERATED_APPS_PATH, appId);

    try {
        console.log(`[Netlify] Deploying ${appId}...`);

        // Step A: Check/Create Site
        const siteIdPath = path.join(appPath, '.netlify-site-id');
        let siteId = '';

        try {
            siteId = await fs.readFile(siteIdPath, 'utf-8');
            siteId = siteId.trim();
        } catch (e) {
            // Not found
        }

        if (!siteId) {
            console.log(`[Netlify] Creating new site for ${appId}...`);
            const siteName = `vibe-${appId.replace(/[^a-zA-Z0-9-]/g, '')}-${Math.floor(Math.random() * 10000)}`;

            // We use 'netlify api createSite' which returns JSON and avoids interactive prompts.
            // Escaping for Windows CMD inside Node's exec: "{\"name\":\"value\"}"
            const apiCmd = `npx netlify api createSite --data "{\\"name\\":\\"${siteName}\\"}"`;

            const { stdout, stderr, error } = await runCommand(apiCmd);

            const siteData = parseNetlifyJSON(stdout);

            if (!siteData || !siteData.site_id) {
                console.error("[Netlify] Site creation failed output:", stdout);
                console.error("[Netlify] Site creation stderr:", stderr);
                throw new Error("Failed to create site via API. " + (stderr || stdout));
            }

            siteId = siteData.site_id;
            await fs.writeFile(siteIdPath, siteId);
        }

        // Step B: Deploy
        console.log(`[Netlify] Deploying to site ${siteId}...`);
        const deployCmd = `npx netlify deploy --prod --dir "${appPath}" --site ${siteId} --json`;
        const { stdout: deployOut, stderr: deployErr } = await runCommand(deployCmd);

        const deployData = parseNetlifyJSON(deployOut);

        if (!deployData || !deployData.deploy_url) {
            console.error("[Netlify] Deploy failed output:", deployOut);
            console.error("[Netlify] Deploy stderr:", deployErr);
            throw new Error("Deployment did not return a URL. " + (deployErr || deployOut));
        }

        res.json({
            success: true,
            url: deployData.deploy_url,
            logs: deployData.logs
        });

    } catch (e) {
        console.error("Deploy failed:", e);
        res.status(500).json({ error: e.message, details: e.toString() });
    }
});

// 6. FETCH URL CONTENT
app.post('/api/fetch-url', async (req, res) => {
    try {
        const { url } = req.body;
        if (!url) return res.status(400).json({ error: "No URL provided" });

        console.log(`[System] Fetching URL: ${url}`);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Failed to fetch URL: ${response.status}`);

        const html = await response.text();

        // Simple text extraction (remove scripts, style, tags)
        // Note: For production verify scraping policies.
        let text = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gmi, "");
        text = text.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gmi, "");
        text = text.replace(/<[^>]+>/g, " ");
        text = text.replace(/\s+/g, " ").trim();

        // Extract Title
        const titleMatch = html.match(/<title>(.*?)<\/title>/i);
        const title = titleMatch ? titleMatch[1] : url;

        res.json({ title, content: text });

    } catch (e) {
        console.error("Failed to fetch URL:", e);
        res.status(500).json({ error: e.message || "Failed to fetch URL" });
    }
});

// 6. SERVE APP ICON (PROXY)
app.get('/api/logo', async (req, res) => {
    try {
        // Fetch from external source
        const iconUrl = "https://placehold.co/128/ff6d00/000000.png?text=VIBE";
        const response = await fetch(iconUrl);

        if (!response.ok) throw new Error("Failed to fetch icon");

        // Set headers
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day

        // Stream the buffer
        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        res.send(buffer);

    } catch (e) {
        console.error("Failed to serve logo:", e);
        res.status(500).send("Error serving logo");
    }
});

// 4. SERVE PREVIEW
app.use('/preview', express.static(GENERATED_APPS_PATH));

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Network Access: http://${LOCAL_IP}:${PORT}`);
    console.log(`SDK Path: ${SDK_PATH}`);
});
