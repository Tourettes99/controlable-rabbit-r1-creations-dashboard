# Example Workflow: Building a "Nebula Notes" App

This guide walks you through the exact steps to create a specific app—a space-themed note-taking tool—so you can see how the Vibe Coding Dashboard works in practice.

## Goal
Create a simple, beautiful note-taking app with a cosmic/neon aesthetic.

---

## Step 1: Launch the Dashboard
1.  Double-click `start_dashboard.bat`.
2.  Wait for the browser to open `http://localhost:5173`.
3.  Ensure the "SYSTEM READY" indicator in the top right is active.

## Step 2: Configure the "Vibe" (Left Panel)
We want something that looks cool (High Chaos) but functions reliably (Mid Complexity).

1.  **Complexity Knob**: Set to **40%**.
    *   *Reason*: We need basic text input and list storage, nothing too complex.
2.  **Chaos Knob**: Set to **75%**.
    *   *Reason*: We want unique, possibly floating or glowing UI elements, not a standard white list.
3.  **Creativity Knob**: Set to **60%**.
    *   *Reason*: Allow the AI some freedom with the layout, but keep it usable.
4.  **Slider - Color Pop**: Slide to **90%** (Max out the neon colors).

## Step 3: Engineer the Prompt (Right Panel)
The prompt is the most important part. Be specific about the visuals and the functionality.

1.  Click into the text area under "Prompt Engineering".
2.  Paste the following prompt:
    > "Create a note-taking app called 'Nebula Notes'. The background should be a deep space void with moving stars. Notes should look like glowing holographic cards. When I hover over a card, it should pulse. Use a neon purple and blue color scheme. Include a title input, a body input, and an 'Add Note' button."

## Step 4: Generate
1.  Click the glowing **GENERATE APP** button.
2.  Watch the log console in the center screen. You'll see:
    *   `> Initializing generation sequence...`
    *   `> Parameters: Complexity 40% | Chaos 75%`
3.  Wait about 10-30 seconds for the AI to build the code.

## Step 5: Test and Deploy (Center Preview)
Once the generation finishes:
1.  **QR Code Popup**: A QR code will automatically appear. You can scan this with your Rabbit R1 to load the app immediately.
2.  **Preview**: The "NO APP LOADED" screen will be replaced by your new app in the center column.

1.  **Visual Check**: Does it have the star background? Are the colors neon purple/blue?
2.  **Functional Check**:
    *   Type "Buy Milk" in the title.
    *   Type "Almond milk preferred" in the body.
    *   Click "Add Note".
3.  **Interaction Check**: Hover over the new note card. Does it pulse or glow?

## Step 6: Refine (Optional)
If the notes are too hard to read because the background is too bright:
1.  Lower the **Chaos Knob** to **30%**.
2.  Click **GENERATE APP** again.
3.  The Dashboard will rebuild the app with a cleaner, more standard layout while keeping the theme.
