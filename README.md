# GYMApp

A personal gym app for the iPhone: a weekly plan with 3D exercises, and a protein tracker.
It works without internet once it has been opened from an https address.

- `npm run dev`: work on the app
- `npm run phone`: build it and serve it on the home Wi-Fi (no offline mode there)
- `npm test`: quick tests
- `npm run test:e2e`: the whole app in Chrome and Safari's engine, also with no internet

To change the plan, edit `src/data/plan.json` and `src/data/guides.json`. For new exercises, also run
`npm run sync-data -- <checkout of talktofit-3d-exercises>` and `npm run posters`.

3D exercises: [TalktoFit](https://github.com/cihataykas/talktofit-3d-exercises) (MIT), with machines from gym3d (MIT).
