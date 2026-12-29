<img src="docs/logo.svg" alt="" width="96">

# Ironbook

A free gym app for your phone. It shows the workout of each day, every exercise in 3D, and keeps track of your sets and protein. It works without internet, and there is no account.

**Your data stays on your device.** What you log is never sent anywhere. Everyone who uses the app has only their own data, on their own phone. [More about your data](#your-data)

<img src="public/social.png" alt="Ironbook with an exercise in 3D, the strength charts and the workout of a day" width="100%">

## Use it as an app

There is nothing to download from an app store. You add it to your Home Screen from the browser, and it then opens full screen like any other app.

**iPhone**

1. Open **https://gaurav4123.github.io/gymapp/** in Safari.
2. Tap the Share button, then **Add to Home Screen**, then **Add**.
3. Open Ironbook from the Home Screen.

**Android**

1. Open **https://gaurav4123.github.io/gymapp/** in Chrome.
2. Open the menu (⋮), then tap **Add to Home screen** or **Install app**.
3. Open Ironbook from the Home screen.

**The first time,** stay online until you see "Saved. Works without internet." at the bottom of the Workout screen. It downloads about 20 MB. After that it also works in a gym without signal.

**Always open it from the Home Screen.** On an iPhone, the app and Safari keep separate data, so what you log in one doesn't show in the other.

**Your first workout:** open today's workout, tap **Start workout**, watch the exercise in 3D, then enter the weight and reps and tap **Save set**. Your charts are under **Progress**, then **Charts**.

## Features

**Workouts**
- A weekly plan: back and biceps, chest and triceps, shoulders and forearms, legs, and a day for obliques and cardio.
- On the double days the focus changes every Monday by itself, for example a back week and then a biceps week.
- The workout of any date, past or future.
- Sets, reps and rest for every exercise, in the order to do them.

**Exercises in 3D**
- 681 exercises. Turn, zoom, pause and slow down the model.
- See the right form next to the common mistakes.
- See which muscles work, and tap one to show only that muscle.
- Set-up steps and cues for every exercise in the starting plan.

**Your own plan**
- Swap, add, remove and reorder exercises, and change sets, reps, seconds or minutes, and rest.
- See an exercise in 3D before you add it.
- Search all exercises, or see only those that suit the day, a muscle or your equipment, such as kettlebells.
- Rename a day, train on a rest day, or make a training day a rest day.
- Undo, and one tap back to the starting plan.

**Set log**
- Weight and reps for every set, filled in from last time.
- A rest timer that starts when you save a set.
- The history of each exercise, with total reps and total weight lifted.

**Progress**
- A calendar with the days you trained and the days that are planned.
- What you did on any date, with new bests marked.
- Charts for every exercise, under Progress and on the exercise itself: the heaviest weight on each date, or the most reps without weight.

**Protein**
- A daily goal of 2 g for each kg of body weight, or your own number.
- Common foods to add with one tap, and your own foods and meals, which you can change and remove.
- The last 7 days next to your goal. Add something you forgot to an earlier day.

**The app itself**
- Works without internet, on the Home Screen of iPhone and Android.
- Free, with no account, ads or tracking.
- Backup to a file, restore on any phone, and a reminder every weekend.
- Tells you when a new version is ready.

## Make the plan yours

Open a workout and tap **Change this workout**. You can swap, add, remove and reorder exercises, change sets, reps and rest, rename the day, train on a rest day or rest on a training day. When you add an exercise, you first see those that suit the day, and all of them with one tap. Tap one to see it in 3D, then add it. "Go back to the starting plan" brings the original back.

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

## Suggest a change

Ideas, bug reports and code are welcome. Open an [issue](https://github.com/Gaurav4123/gymapp/issues), or send a pull request from your own fork. [CONTRIBUTING.md](CONTRIBUTING.md) shows how.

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

3D exercises and player: [TalktoFit](https://github.com/cihataykas/talktofit-3d-exercises) (MIT) by [@cihataykas](https://x.com/cihataykas), with machines from [gym3d](https://github.com/devteamdrew/gym3d) (MIT) by [@drewdevteam](https://x.com/drewdevteam). Windshield wipers are made from TalktoFit files by [scripts/wipers.mjs](scripts/wipers.mjs). Their licences are in [public/data](public/data) and [src/player](src/player). The rest is under the [MIT licence](LICENSE).

This app gives general training information, not medical advice. Stop if something hurts.
