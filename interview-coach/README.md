# Interview practice coach

Students type answers to common Poly and ITE EAE interview questions. Claude tells them what works, what to improve, and shows a clearer version that uses only their own facts.

- `dist/interview-coach.js` is the chat window on the website, including the question list.
- `Code.gs` runs in Google Apps Script. It keeps the Claude key secret, limits daily use and passes answers to Claude. It does not save answers.

## Set it up once

1. **Get a Claude key.** Sign in at https://platform.claude.com, add US$5 credit under Billing and keep auto-reload off. Create an API key and copy it.
2. **Make the script.** Open https://script.google.com and choose New project. Delete what is there, paste in all of `Code.gs`, and save.
3. **Add your key.** Open Project Settings (the cog), then Script Properties. Add a property called `CLAUDE_API_KEY` and paste your key as the value. Save.
4. **Test it.** Go back to the Editor, choose `testCoach` in the toolbar and press Run. Allow access when Google asks. The log should say "IT WORKS!".
5. **Publish it.** Choose Deploy, New deployment, Web app. Set "Execute as" to Me and "Who has access" to Anyone. Copy the web app link, which ends in `/exec`.
6. **Connect the website.** Put that link between the quotes after `COACH_URL=` in `dist/interview-coach.js`.

The link may be public. The key must never go in this repository.

## Change it later

- **Daily limit:** it is 2,000 replies. To change it, add a Script Property called `DAILY_LIMIT` with a number. The change works straight away.
- **Turn it off:** set `DAILY_LIMIT` to `0`. Delete it to turn the coach back on.
- **Who can use it:** anyone who opens the website. There is no class code, so the daily limit and your prepaid credit cap the cost. Keep auto-reload off.
- **Questions:** edit the lists at the top of `dist/interview-coach.js`.
- **How the coach replies, or the Claude model:** edit `SYSTEM_PROMPT_` or `MODEL_` in Code.gs. Then choose Deploy, Manage deployments, Edit, New version, so the link stays the same.
