# InboxPilot AI

InboxPilot AI is an intelligent email assistant that helps users manage Gmail more efficiently using Google Gemini AI. It analyzes emails, generates summaries, identifies important information, extracts action items, and allows users to interact with their inbox using natural language.

## Features

- Gmail OAuth authentication
- AI-powered email summaries
- Smart email search
- Email categorization
- Priority detection
- Action item and deadline extraction
- Natural language chat assistant
- Plain text and HTML email viewer
- Modern responsive interface

## Tech Stack

- React
- TypeScript
- Node.js
- Express
- Google Gemini API
- Gmail API
- Google OAuth 2.0
- Tailwind CSS

## Installation

Clone the repository:

```bash
git clone https://github.com/Alishba-Nazem/Inbox-Pilot-AI.git
cd Inbox-Pilot-AI
```

Install dependencies:

```bash
npm install
```

Create a `.env` file and add:

```env
GOOGLE_CLIENT_ID=YOUR_CLIENT_ID
GOOGLE_CLIENT_SECRET=YOUR_CLIENT_SECRET
GOOGLE_REDIRECT_URI=http://localhost:3001/api/auth/callback

GEMINI_API_KEY=YOUR_GEMINI_API_KEY

DEFAULT_AI_PROVIDER=gemini
FORCE_DEMO_MODE=false
```

Run the project:

```bash
npm run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:3001`

## Project Structure

```
backend/
frontend/
package.json
```

## License

MIT License.
