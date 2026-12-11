# Daily refresh of the Bayuti social news board

Live link: https://sussle.github.io/ctl-board/news/  (hosted from this folder by GitHub Pages)

Each morning, ready by 08:45 London, for the cycle 12:00 today to 11:59 tomorrow:

1. Archive yesterday: copy news/index.html and news/img/ into news/archive/<yesterday YYYY-MM-DD>/ (keep relative paths working).
2. Research today's UK news: mortgage rates, Bank of England, house prices, first time buyers, renting, household debt, deposits, government housing policy. Use primary or reputable sources only and keep each figure's source link.
3. Edit news/index.html (data only, keep the code):
   - `DAY='YYYYMMDD'` (next to `const COL='newsboard'`) to today's date. Never change COL: the Google Sheet storage only accepts plain lowercase letters (2 to 12) as the collection name, so the date goes in DAY.
   - Also set `PREV_DAY='YYYYMMDD'` and `PREV_PATH='archive/YYYY-MM-DD/'` to yesterday (next to DAY). These feed the "Yesterday: not posted" and "Yesterday: posted" views, which read news/days/<PREV_DAY>.json and yesterday's statuses. Keep the line `window.__BOARD={P,DAY};` right after the STORE line. export_visuals.py writes news/days/<DAY>.json for today; check yesterday's file exists before you push.
   - Header pill dates, the cycle times in `pos()` (Thu/Fri become today/tomorrow), and the hooks heading if the story changes.
   - `S` (sources), `H` (6 to 8 hooks), `P` (20 posts: li1 to li4, fb1 to fb4, ig1 to ig4, tt1 to tt4, ctl1 to ctl4) with the same time slots.
4. Photos: generate with the Figma MCP (file "Bayuti news board photos", key 5VQLLCnLiZ4t8BxGFDunao): realistic, diverse UK people, families, homes, moving in or out, gardens, with empty space at the top or bottom for text, no text or logos in the image. Download each to news/img/photos/<name>.jpg and use it as the 7th argument of `T(...)`. Wrap one word of the big line in <u></u> for the green highlight. Use a photo on at least one tile per post that has tiles; keep plain brand tiles for data slides.
5. Run `python3 news/tools/export_visuals.py` from the repo root, look at a few PNGs, then commit and push to main.

Rules for every post
- Bayuti narrative: debt, people and their money, the gap getting wider, people feeling they can't do anything about it. Answer: Own together. Owe no one. A home you own, without owing anyone. The standard line is exactly "A home you own, without owing anyone." (never "anything").
- CrowdtoLive® narrative: an easy, full process to co own a home through the app; "the product you didn't know you wanted, and now it exists". Always write CrowdtoLive® with the ®.
- Channels: LinkedIn = us against the system, smart commentary, a real question; Facebook = we are here for you, here is how; Instagram = the news made swipeable, how to, traps; TikTok = hooks and scripts; CrowdtoLive® = a 4 chapter story across the cycle.
- No dash symbols anywhere in copy ("first time buyer", "2 year fix"). No alcohol imagery. Brand colours navy #000F96, green #00A569.
- Never invent figures, customers or testimonials. Every number gets a source link on its card.
- No investing promotion without the full prescribed FCA risk warning; avoid Amana and Wakala unless asked. Amana copy never uses saving, savings or saved.
- Posts that explain how CrowdtoLive® or the app works are flagged p:1 ("Sign off first"): Anouar, then SJ.
- Facebook group posts come from a named team member who says they work at Bayuti.

LinkedIn library tab
- The nav in news/index.html ends with `<a href="linkedin/">LinkedIn library</a>`. Keep it when you edit the board each morning, and keep it in archived copies (point it to `../../linkedin/` there).
- news/linkedin/ is the sales LinkedIn library: news/linkedin/index.html with one image per post in news/linkedin/img/<post id>.jpg. Its content comes from the Sussle/bayuti-linkedin-library repo; refresh it from there when posts are added or approved.
