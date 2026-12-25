# Contribute to Ironbook

You don't need permission to start. You work in your own copy, and nothing changes in the app until the pull request is merged.

## Send a change

1. **Fork** this repository with the button at the top right.
2. Get your fork and make a branch:

   ```sh
   git clone https://github.com/<your username>/gymapp.git
   cd gymapp
   git checkout -b my-change
   npm install
   npm run dev
   ```

3. Make the change, and add a test for it.
4. Check it:

   ```sh
   npm test
   npx playwright install webkit
   npm run test:e2e   # also needs Google Chrome
   ```

5. Commit and push it to your fork:

   ```sh
   git commit -am "Say what the change does"
   git push -u origin my-change
   ```

6. Open your fork on GitHub and choose **Compare & pull request**. Say what changed and why, and add a screenshot if it can be seen.

For something big, open an [issue](https://github.com/Gaurav4123/gymapp/issues) first, so that you don't do work that doesn't fit.

## What fits

- It works without internet, and is free.
- What people log stays on their own phone: no accounts, tracking or requests to other servers.
- It is easy to use with one hand in a gym. Keep screens calm and buttons at least 44 px.
- Saved data and old backups keep working. The names that start with `gymapp:` stay as they are.
- 3D files and pictures need a licence that lets everyone use them.

Your own workout plan doesn't need a pull request: change it in the app, or edit `src/data/plan.json` in your fork. Your contribution is shared under the [MIT licence](LICENSE).
