# AI Weather Companion

A weather app that doesn't just show numbers — it **reasons about them**. Real weather data comes from the free Open-Meteo API; an AI layer (**Google Gemini**, free tier) turns that data into outfit advice, activity suggestions, precaution tips, and a natural-language Q&A assistant.

## What makes it "unique"

Most weather apps stop at showing you numbers. This one adds an AI assistant that:

- 👕 **Tells you what to wear** based on real-time temperature, wind, and conditions
- 🏃 **Suggests activities** suited to the day's weather
- ⚠️ **Flags precautions** (e.g. "high humidity, stay hydrated" or "strong winds, secure loose items")
- ✨ **Writes a one-line poetic description** of the weather automatically
- 💬 **Answers free-form questions** like "will it rain later?" or "is this good running weather?"

The AI always answers using the *actual current weather data* for your searched location — it's not guessing, it's reasoning over real numbers pulled from the API.

## Files

```
ai-weather-app/
├── index.html   # Page structure (weather card + AI chat panel)
├── style.css    # Glassmorphism UI styling
├── script.js    # Weather fetching + Gemini AI integration
└── README.md    # This file
```

## Setup

1. Unzip the folder and open it in VS Code (or just double-click `index.html`).
2. **Weather works immediately** — no key needed (Open-Meteo is free and keyless).
3. **To enable the AI features**, get a free Gemini API key:
   - Go to **[aistudio.google.com/apikey](https://aistudio.google.com/apikey)**
   - Sign in with a Google account
   - Click **Create API key** — no credit card required for the free tier
   - Copy the key (starts with `AIza...`)
4. In the app, click the ⚙️ icon top-right, paste the key, and click **Save**.
   - The key is stored only in your browser's `localStorage` — it never touches any server of ours.

## Why Gemini instead of a paid API?

Google's Gemini API has a genuinely free tier (no card, no trial expiry) that's generous enough for a personal project like this — a handful of short weather questions a day won't come close to the limit. That makes it a better fit for a downloadable demo app than a pay-as-you-go API.

If you outgrow the free tier or want a different model's "voice," you can swap providers by editing the `callGemini` function in `script.js` — the rest of the app (weather fetching, chat UI, quick actions) doesn't need to change.

## ⚠️ Security note for public deployment

This app calls the Gemini API **directly from the browser**, using your API key in the request. That's fine for:

- Personal, local use
- Learning/prototyping

It's **not safe** for:
- Publicly deploying this site as-is (anyone could view your key in DevTools/network tab and use up your free quota)
- Sharing the page with others while your key is saved in it

For a production version, you'd want a small backend (Node/Express, Cloudflare Worker, etc.) that holds the API key server-side and proxies requests — happy to help build that version if you want to deploy this publicly.

## How the AI integration works (in `script.js`)

- `callGemini(prompt)` — sends the user's question to Gemini, along with a compact summary of the current weather as system context, so answers are grounded in real data.
- `fetchAiMoodLine()` — automatically requests a one-line poetic weather description whenever new weather data loads.
- `askAi(prompt)` — powers both the quick-action buttons and the free-text chat box, rendering a chat-style conversation log.

## Customization ideas

- Add a °C/°F toggle
- Persist chat history in `localStorage`
- Add a backend proxy to make it safe for public deployment
- Stream AI responses token-by-token instead of waiting for the full reply
- Let the user pick between Gemini models (e.g. `gemini-2.5-flash` for speed, `gemini-2.5-pro` for more nuanced answers)
