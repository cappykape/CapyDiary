# CapyDiary

> *Your bestie who listens. The page that remembers.*

CapyDiary is a pocket-sized AI companion powered by the **Google Gemini API**, designed to make everyday conversations feel a little more personal. Chat with customizable AI personalities, enjoy daily conversations, and turn meaningful moments into AI-generated diary entries.

A cozy digital space for conversation, reflection, and self-expression.

---

## Overview

CapyDiary brings AI companionship and personal journaling together in a simple, customizable experience.

### Features

| Feature | Description |
|---|---|
| **AI Conversations** | Chat with an AI companion powered by Gemini (Free tier). |
| **Custom Personas** | Choose AI personalities with different styles and ways of talking. |
| **AI Diary Entries** | Turn your conversations and memories into diary entries. |
| **Daily Chats** | Enjoy casual daily chats that don't have to be saved forever. |
| **Account & Login** | Sign in, manage your session, and access your account. |
| **User Settings** | Change your account details and personal preferences. |
| **Diary Compression** | Adjust how your diary entries are shortened and saved. |
| **Sounds & Music** | Enjoy sound effects for clicks and messages, plus optional background music. |
| **Password Recovery** | Test the password reset feature during development. |

---

## Technology

- **Frontend:** HTML5, CSS3, JavaScript
- **Backend:** Node.js
- **AI Integration:** Google Gemini API
- **Package Management:** npm

---

## Getting Started

Follow the instructions below to set up CapyDiary on your local machine.

### Prerequisites

- [Node.js](https://nodejs.org/) and npm
- [Git](https://git-scm.com/)
- [Google AI Studio API key](https://aistudio.google.com/api-keys)
- [Visual Studio Code](https://code.visualstudio.com/) with Live Server (recommended)

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd CapyDiary
```

Replace `<your-repository-url>` with the URL of your repository.

### 2. Install Dependencies

Navigate to the backend folder and install the required packages:

```bash
cd backend
npm install
npm install @google/genai dotenv
```

- `@google/genai` — Connects CapyDiary to the Google Gemini API.
- `dotenv` — Loads environment variables from your `.env` file.

### 3. Configure your environment

Create a `.env` file inside the `backend/` directory:

```env
GEMINI_API_KEY=your_actual_api_key_here
```

Replace the placeholder with your Gemini API key.

> **Security note:** Keep your API key on the backend. Never commit `.env` files or expose credentials in client-side JavaScript. Ensure `.env` is listed in `.gitignore`.

### 4. Start the backend

From the `backend/` directory, run:

```bash
node server.js
```

Keep the server running while using the application.

### 5. Launch the application

Open the root `index.html` file using Live Server or another static file server.

Ensure the frontend is configured to connect to the correct backend address and port.

---

## Project Structure

```text
CapyDiary/
├── backend/
│   ├── .env.example
│   ├── compression.js
│   ├── personas.js
│   ├── server.js
│   └── package.json
├── css/
├── Final-Assets/
│   └── audio/
├── html/
├── js/
│   └── audio.js
├── index.html
└── README.md
```

---

## Configuration & Troubleshooting

<details>
<summary><strong>Gemini API rate limits</strong></summary>

API usage may be subject to rate limits depending on your account and selected model. If requests fail, check your API quota, network connection, and backend logs before retrying.

</details>

<details>
<summary><strong>Backend connection issues</strong></summary>

- Confirm that the backend server is running.
- Verify the API address and port configured in the frontend.
- Inspect the browser console and backend terminal for errors.

</details>

<details>
<summary><strong>Environment variable issues</strong></summary>

- Confirm that `backend/.env` exists.
- Check that the variable is named `GEMINI_API_KEY`.
- Verify that the backend loads environment variables at startup.

</details>

---

## Security & Privacy

Before deploying CapyDiary publicly, review the following:

- Keep API keys and sensitive credentials server-side.
- Enforce server-side validation and authentication checks.


**Note:** The current password recovery demo logs authorization codes to the server console. It should not be used as-is in a production environment.

---

## License

## Credits & Asset Attribution

### Graphics & Visual Assets
All graphics used in CapyDiary are digitally drawn or edited using [Canva](https://www.canva.com/). No AI-generated graphics are used in this project.

### Sounds & Music
Sound effects and music are sourced from [Pixabay](https://pixabay.com/), in accordance with the applicable content licenses and usage terms.

### Purpose & Usage
CapyDiary is developed and shared for **educational purposes only**. The project is intended for learning, experimentation, and demonstration.

Please respect the rights of the original creators and review the applicable licenses before reusing or redistributing any third-party assets.

---
