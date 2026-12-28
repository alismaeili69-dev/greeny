# Greeny

A guitar practice planner for the phone. Plain HTML, CSS and JavaScript, no build step.

- `data.js`: starting library (course, lesson and song names with links only) and the academy's own YouTube videos for them
- `planner.js`: the rules that make a day's plan
- `art.js`: the drawings
- `sync.js`: saves progress as JSON to a separate private repo through GitHub's API
- `app.js`: the screens
- `logo.svg`: the logo, a G that is also a guitar. The PNG files are made from it

Before every release run `node tools/stamp.mjs`, which writes the new version into `index.html` and `sw.js`, so phones pick it up as a whole.

Run the tests with `npm test`. To try it locally, run `python3 -m http.server` and open http://localhost:8000.

Practice data and access tokens never belong in this repo. The app keeps its token on the phone.
