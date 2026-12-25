# GYMApp

A free gym app for your phone. It shows the workout of each day, every exercise in 3D, and keeps track of your sets and protein. It works without internet, and there is no account.

**Your data stays on your device.** What you log is never sent anywhere. Everyone who uses the app has only their own data, on their own phone. [More about your data](#your-data)

<img src="docs/screens.webp" alt="The workout of a day, the calendar, an exercise in 3D, and changing a workout" width="100%">

## What it does

- **Workout of any date.** The starting plan is back and biceps, chest and triceps, shoulders and forearms, legs, and a day for obliques and cardio. On the double days the focus changes every Monday, for example a back week and then a biceps week.
- **681 exercises in 3D.** Turn the model, slow it down, see which muscles work and what the common mistakes look like.
- **Strength charts.** A line for each exercise, from your own log.
- **Set log.** Weight, reps, rest timer, your last sessions and new bests.
- **Calendar.** What you did on a date, and what is planned.
- **Protein tracker.** The goal is 2 g for each kg of body weight, and you can change it. Your own foods and meals are kept, to add with one tap.

## Put it on your phone

Open **https://gaurav4123.github.io/gymapp/** in the phone's browser.

- **iPhone:** in Safari, tap Share, then Add to Home Screen.
- **Android:** in Chrome, open the menu, then Add to Home screen.

Open it once from the Home Screen while you are online and wait for "Saved. Works without internet." It downloads about 20 MB.

## Make the plan yours

Open a workout and tap **Change this workout**. You can swap, add, remove and reorder exercises, change sets, reps and rest, rename the day, train on a rest day or rest on a training day. When you add an exercise, you first see those that suit the day, and all of them with one tap. "Go back to the starting plan" brings the original back.

On days with two versions, you change the week that is on the screen. The other week stays as it is.

## Your data

Your sets, protein, foods and changes to the plan stay in the browser on your phone. The app has no server or account and doesn't send them anywhere, so nobody else can see them, including the person who runs the site. That also means it is gone if you clear the browser's data or lose the phone, so the app reminds you every weekend to use **Save a backup**. The file goes only where you put it. **Restore a backup** brings it back, also on another phone.

## Put up your own copy

You need only a GitHub account.

1. Fork this repository.
2. In your fork, open Settings, then Pages, and choose **GitHub Actions** as the source.
3. Open the Actions tab, enable workflows, choose **Publish the app** and tap **Run workflow**.

After a few minutes the app is at `https://<your username>.github.io/<name of the fork>/`. If your GitHub account has its own domain, it uses that domain. **Sync fork** gets later updates and publishes them.

To give your copy another starting plan, edit [src/data/plan.json](src/data/plan.json). Exercise ids are in [src/data/catalog.json](src/data/catalog.json), and set-up steps and cues are in [src/data/guides.json](src/data/guides.json). The tests in [src/plan/plan.test.ts](src/plan/plan.test.ts) describe the original plan and run before publishing, so change them too.

## Work on the code

Needs Node 24.

```sh
npm install
npm run dev        # work on the app
npm test           # quick tests
npx playwright install webkit
npm run test:e2e   # the whole app, in Chrome and in Safari's engine
```

After a change to the starting plan, `npm run sync-data -- <checkout of talktofit-3d-exercises>` updates which exercises are saved for offline use at the first visit.

## Credits

3D exercises and player: [TalktoFit](https://github.com/cihataykas/talktofit-3d-exercises) (MIT), with machines from gym3d (MIT). Windshield wipers are made from TalktoFit files by [scripts/wipers.mjs](scripts/wipers.mjs). Their licences are in [public/data](public/data) and [src/player](src/player). The rest is under the [MIT licence](LICENSE).

This app gives general training information, not medical advice. Stop if something hurts.
