# Vibe Coding Dashboard for Rabbit R1

> **Status**: v2.0 (Netlify Integration Enabled)

A "DJ Mixer" style interface for generating and deploying web apps for the Rabbit R1 device using Google Gemini 1.5 Flash.

## Features
- **🎛️ Vibe Mixing**: Control Complexity, Chaos, and Creativity with physical-style knobs.
- **🎨 Real-time Preview**: See your app built in real-time.
- **☁️ 1-Click Deploy**: Deploy directly to Netlify to make your app public.
- **📱 R1 Ready**: Generates a QR code formatted specifically for the Rabbit R1's vision scanner.
- **🧠 Context Awareness**: Upload documentation or libraries to "teach" the AI new tricks.

## Quick Start

1.  **Install Dependencies**:
    -   Requires Node.js installed.
    -   Add your API Key to `server/.env`:
        ```
        GEMINI_API_KEY=your_key_here
        ```

2.  **Run**:
    -   Double-click `start_dashboard.bat` (Windows).
    -   OR run `npm start` in both `server` and `dashboard` directories.

3.  **Generate & Deploy**:
    -   Open `http://localhost:5173`.
    -   Enter a prompt (e.g., "A pomodoro timer using dark red colors").
    -   Hit **Generate**.
    -   Click **Connect Netlify** -> **Deploy**.
    -   Scan the QR code with your R1.

## Documentation
-   [User Guide](documentation/USER_GUIDE.md)
-   [Technical Docs](documentation/TECHNICAL_DOCS.md)
-   [Example Workflow](documentation/EXAMPLE_WORKFLOW.md)

## License
MIT
