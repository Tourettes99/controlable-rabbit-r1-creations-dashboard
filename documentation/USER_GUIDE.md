# Vibe Coding Dashboard - User Guide

## Getting Started

### Prerequisites
-   **API Key**: Ensure you have a valid Google Gemini API Key added to `server/.env`.
-   **Netlify Account**: Required for hosting apps accessible by the Rabbit R1.
-   **Internet Connection**: Required for AI generation and Netlify deployment.

### Launching the App
1.  Navigate to the `CONTROLLABLE DASHBOARD` folder.
2.  Double-click `start_dashboard.bat`.
3.  Two terminal windows will open (one for the server, one for the dashboard).
4.  Your default web browser will automatically open to `http://localhost:5173`.

---

## Using the Interface

The interface is designed like a DJ mixer. You "mix" your app parameters before "dropping the beat" (generating code).

### 1. The Mixer (Left Panel)
Adjust these controls to influence the AI's coding style:
-   **Complexity Knob**: Controls how feature-rich the app is.
    -   *Low*: Simple, minimal logic.
    -   *High*: Advanced features, complex interactions.
-   **Chaos Knob**: Controls the randomness of the design.
    -   *Low*: Standard, clean layouts.
    -   *High*: Experimental, avant-garde designs.
-   **Creativity Knob**: Controls how much "improvisation" the AI does.
-   **Sliders**: Fine-tune visual aspects (UI Density, Animation Speed, Color Pop).
-   **Advancement Level**:
    -   **Basic**: Standard generation.
    -   **Pro**: More refined outputs.
    -   **God Mode**: Full experimental power.

### 2. The Prompt Deck (Right Panel)
-   **Prompt Area**: Type a description of the app you want to build.
    -   *Example*: "A retro-style synthwave music player with a visualizer."
    -   *Example*: "A productivity timer that grows a virtual plant."
-   **Knowledge Base**: Upload files or add URLs to give the AI context (e.g., documentation, libraries).
-   **Generate Button**: Click the glowing button to start generation. Status is tracked in the header.

### 3. The Preview Stage (Center)
-   **Live Preview**: Once generated, your app appears immediately in the central window.
-   **Tabs**:
    -   **Code**: View the generated source code (HTML/CSS/JS).
    -   **Design**: Overview of the design tokens used.
    -   **Goal**: View your original objective and prompt.

### 4. Deploying to Rabbit R1
To load your app on the Rabbit R1 device, it must be hosted online.
1.  **Connect Netlify**: Click the "CONNECT NETLIFY" button in the header if you are not logged in. Authorize the application in the browser window that pops up.
2.  **Deploy**: Once logged in and an app is generated, click **DEPLOY TO NETLIFY**. The system will build and upload your app.
3.  **QR Code**: After deployment, an **ONLINE** badge will appear. Click the **QR CODE** button.
4.  **Scan**: Use your Rabbit R1 vision camera to scan the QR code. The app will load directly on the device.

### 5. Responsive Design
-   The dashboard is fully responsive. You can use it on:
    -   **Desktop/Ultrawide**: Full 3-column "Bento" layout.
    -   **Tablet**: 2-column adaptive layout.
    -   **Mobile**: Single-column vertical stack.

## Troubleshooting
-   **"System Ready" but nothing happens**: Check the server terminal window for errors. Ensure your API key is correct.
-   **Netlify Login Issues**: If the browser doesn't open, ensure you are running the dashboard locally. You can also try running `npx netlify login` manually in the `server` directory.
-   **Deployment Failed**: Check the server logs. Ensure you have internet access and a valid Netlify account.
