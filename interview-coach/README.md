# Interview practice coach

Students type answers to common Poly and ITE EAE interview questions. Claude tells them what works, what to improve, and shows a clearer version that uses only their own facts.

- `dist/interview-coach.js` is the chat window on the website, including the question list.
- `Code.gs` runs in Google Apps Script. It keeps the Claude key secret, checks the class code, limits daily use and passes answers to Claude. It does not save answers.

## Set it up once

1. **Get a Claude key.** Sign in at https://platform.claude.com, add US$5 credit under Billing and keep auto-reload off. Create an API key and copy it.
2. **Make the script.** Open https://script.google.com and choose New project. Delete what is there, paste in all of `Code.gs`, and save.
3. **Add your secrets.** Open Project Settings (the cog), then Script Properties. Add `CLAUDE_API_KEY` (your key) and `CLASS_CODE` (a code for students). Save.
4. **Test it.** Go back to the Editor, choose `testCoach` in the toolbar and press Run. Allow access when Google asks. The log should say "IT WORKS!".
5. **Publish it.** Choose Deploy, New deployment, Web app. Set "Execute as" to Me and "Who has access" to Anyone. Copy the web app link, which ends in `/exec`.
6. **Connect the website.** Put that link between the quotes after `COACH_URL=` in `dist/interview-coach.js`.

The link may be public. The key and class code must never go in this repository.

## Change it later

- **Class code or daily limit:** edit Script Properties (`CLASS_CODE`, `DAILY_LIMIT`). The change works straight away.
- **Turn it off:** delete `CLASS_CODE` from Script Properties, or empty `COACH_URL`.
- **Questions:** edit the lists at the top of `dist/interview-coach.js`.
- **How the coach replies, or the Claude model:** edit `SYSTEM_PROMPT_` or `MODEL_` in Code.gs. Then choose Deploy, Manage deployments, Edit, New version, so the link stays the same.
