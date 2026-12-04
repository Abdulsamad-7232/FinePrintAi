# FinePrint AI

FinePrint AI helps you spot clauses worth a closer look in contracts, rental agreements, and job offer letters. Paste text or upload a PDF, then receive a plain-English summary, a risk score, potential red flags, and missing protections.

> **Important:** FinePrint AI provides informational analysis, not legal advice. AI can miss context or make mistakes. Consult a qualified lawyer before making legal or financial decisions. Avoid uploading highly sensitive personal information.

## Run locally

1. Install Node.js 20.9 or later.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local` and add either an `OPENAI_API_KEY` or `GEMINI_API_KEY`.
4. Start the development server: `npm run dev`
5. Open [http://localhost:3000](http://localhost:3000).

The API route supports OpenAI (default model `gpt-4o-mini`, configurable with `OPENAI_MODEL`) or Gemini (default `gemini-2.0-flash`, configurable with `GEMINI_MODEL`). OpenAI takes precedence if both keys are present.

## PDF handling

PDF text is extracted in the browser with `pdfjs-dist`; only extracted text is sent to `/api/analyze`. The original PDF is not uploaded to the server.
