# Vibe Coding Dashboard - Technical Documentation

## Overview
The Vibe Coding Dashboard is a comprehensive web-based tool designed to generate applications for the Rabbit R1 device using generative AI. It features a high-fidelity, "glassmorphic" UI that allows users to control generation parameters through a mixing-console-inspired interface. It integrates with Netlify for immediate deployment of generated apps.

## System Architecture

### 1. Frontend (`/dashboard`)
-   **Framework**: React (Vite)
-   **Language**: TypeScript (`.tsx`)
-   **Styling**:
    -   **Tailwind CSS v3.4**: Configured with responsive grid utilities (`grid-cols-4` to `grid-cols-12`).
    -   **Theme**: Strict Material Design 3 Dark Theme (Pitch Black `#000000`, Dark Grey Surfaces `#1c1b1f`, Orange Accents `#ff6d00`).
-   **Key Components**:
    -   `App.tsx`: Main application logic, state management, and responsive layout.
    -   `NetlifyManager.tsx`: Handles authentication and deployment status with the backend.
    -   `BentoCard.tsx`: Adaptive container component supporting responsive `col-span` classes.
    -   `QRCodeGenerator.tsx`: Generates R1-compatible QR codes.
    -   `Knob.tsx` / `Slider.tsx`: Custom UI controls.

### 2. Backend (`/server`)
-   **Framework**: Node.js + Express
-   **Language**: JavaScript
-   **AI Integration**: Google Generative AI (Gemini 1.5 Flash)
-   **Deployment Integration**: Netlify CLI (via `child_process.exec`)
-   **Key Endpoints**:
    -   `POST /api/generate`: Accepts prompt and parameters, calls Gemini API, and generates app files.
    -   `POST /api/netlify/login`: Triggers interactive Netlify login.
    -   `POST /api/netlify/deploy`: Deploys a generated app directory to a new Netlify site via API.
    -   `GET /api/netlify/status`: Checks current authentication status.
    -   `GET /preview/*`: Serves the generated static files for the iframe preview.
    -   `POST /api/knowledge/add`: Helper to manage RAG knowledge base files.

### 3. File Structure
```
CONTROLLABLE DASHBOARD/
├── dashboard/              # Frontend React Application
│   ├── src/
│   ├── public/
│   └── package.json
├── server/                 # Backend Node.js Application
│   ├── server.js           # Main server logic and API endpoints
│   ├── .env                # API Keys (GEMINI_API_KEY)
│   ├── generated-apps/     # Output directory for generated R1 apps
│   └── knowledge_base/     # Uploaded context documents
├── documentation/          # Project Documentation
├── .gitignore              # Git configuration
└── start_dashboard.bat     # Automated startup script
```

## Data Flow
1.  **User Input**: User sets controls (Complexity, Chaos, Creativity) and enters a prompt in the React frontend.
2.  **Generation Request**: Frontend sends a JSON payload to `http://localhost:3001/api/generate`.
3.  **AI Processing**:
    -   Server constructs a system prompt for Gemini 1.5 Flash.
    -   Gemini returns JSON-formatted code for the app.
    -   Server writes files to a unique folder in `server/generated-apps/{timestamp}`.
4.  **Deployment (Optional)**:
    -   User clicks "Deploy".
    -   Server invokes `netlify api createSite` (if new) and `netlify deploy`.
    -   Public URL is returned to the frontend.
5.  **Access**:
    -   Frontend generates a QR code pointing to the Netlify URL.
    -   Rabbit R1 scans code -> Opens web app.

## Configuration
-   **Authentication**:
    -   Gemini: Requires `GEMINI_API_KEY` in `server/.env`.
    -   Netlify: Requires interactive OAuth login via CLI (`npx netlify login`).
-   **Ports**:
    -   Frontend: `5173` (Default Vite port)
    -   Backend: `3001`
