# Code Review Assistant

A web app where you paste code and get an AI-generated review (summary, issues, suggestions, corrected code).

## Setup

1. **Install Node.js** if you don't have it: https://nodejs.org (LTS version).

2. **Install dependencies** — in this folder, run:
   ```
   npm install
   ```
   This reads `package.json` and downloads express, openai, dotenv, and cors into a `node_modules` folder.

3. **Add your OpenAI API key**:
   - Get a key at https://platform.openai.com/api-keys (you'll need a funded OpenAI account).
   - Copy `.env.example` to a new file named `.env`:
     ```
     cp .env.example .env
     ```
   - Open `.env` and replace `paste_your_key_here` with your real key.

4. **Start the server**:
   ```
   npm start
   ```
   You should see: `Code review assistant running at http://localhost:3000`

5. **Open the app**: go to `http://localhost:3000` in your browser.

6. Paste some code, pick the language, click **Review Code**.

## Notes

- Never commit your `.env` file to git or share it — it contains your private API key.
- Each review call uses the `gpt-4o-mini` model, which is inexpensive but does cost a small amount per request (billed to your OpenAI account).
- The 20,000-character limit on submitted code is a safeguard against accidentally huge/expensive requests — adjust it in `server.js` if needed.
