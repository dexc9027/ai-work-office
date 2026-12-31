# AI Work Office

A company simulation where you are the President. Choose an industry, fill a whole office tower
with staff, walk through it in 3D, call meetings, type instructions and decide what your people may
decide without you.

It is plain HTML, CSS and JavaScript with no build step. Everything runs and saves on the device.

## Play on your computer

Needs Node.js 24 or newer.

    npm start

Then open http://localhost:5173. (Opening `index.html` directly does not work, browsers block modules there.)

## Put it on the web with GitHub Pages

1. Create a GitHub repository and push this folder to the `main` branch.
2. In the repository open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. The *Web* workflow publishes the game after every push. The address appears in the Actions run.

On Android, Chrome can also install that page as an app from its menu.

## Get the Android APK

1. In the repository open **Actions > Android APK > Run workflow**.
2. When it finishes, download `ai-work-office-apk` from the run and unzip it.
3. Copy the APK to the phone and open it. Android asks you to allow installs from this source.

Pushing a tag such as `v1.0.0` also attaches the APK to a GitHub release.

The APK is signed with a debug key, which is fine for installing it yourself but not for Google Play.
The key is kept in the Actions cache, which GitHub empties when it is unused for a while. If Android then
refuses to update the app, export your session, uninstall, install the new APK and import the session.
To avoid that, store your own `debug.keystore` as a base64 repository secret named `DEBUG_KEYSTORE_BASE64`.

To build locally you need Android Studio and JDK 21: `npm ci`, `npm run android`, then `npx cap open android`.

## Walking around

| | Computer | Phone |
|---|---|---|
| Walk | W A S D or arrow keys, Shift to run | The stick |
| Look around | Drag | Drag |
| Zoom | Mouse wheel | Pinch |
| Go somewhere | Click the floor or a person | Tap the floor or a person |
| Talk, lift, coffee, doors | E | The yellow button |

**Map** shows the flat overview instead. A device that cannot show 3D gets the map by itself.
The game saves every few seconds while you play, including where you stand.

## How the company earns

| Industry | Income |
|---|---|
| Fintech & Payments | Only the MDR: a percentage of every payment its merchants take. Interchange and scheme fees are paid out of it. |
| All others | Only product sales and maintenance contracts. Every delivered order adds a contract. |

The MDR is set under **Finance** or by typing `Set the MDR to 1.6%`. A higher rate earns more per payment,
but merchants leave over the next two months. The rates and fees in the game are invented examples.

## What you can type to your staff

| You want | For example |
|---|---|
| A new department | `Introduce a new department called Data Science` |
| People | `Hire 2 senior backend engineers`, `Stop hiring` |
| Pay | `Give Marketing a 5% raise`, `Bonus of $1000 for everyone`, `Promote Kai` |
| Moves | `Transfer Kai to Sales`, `Fire Kai`, `Close the Legal department` |
| Business | `Run a campaign with $50k`, `Bring in more customers`, `Raise prices by 5%`, `Cut costs`, `Take a loan` |
| Fintech | `Set the MDR to 1.6%`, `Lower the credit card MDR by 0.1`, `Bring in more merchants` |
| Maintenance | `Sell more maintenance contracts`, `Raise the maintenance fee by 5%` |
| Operations | `Run a security audit`, `Upgrade the servers`, `Launch a new product`, `Work overtime` |
| Answers | `Why did our profit change?`, `Should we raise the MDR?`, `Can we afford $200k?`, `Who should be promoted?`, `What slows you down?`, `Did you have lunch?` |
| Your secretary | `What should I do?`, `Skip 2 weeks`, `Approve everything`, `Let Finance decide` |

A question never changes anything, an instruction does. What nobody can answer or do at once becomes an
assignment, and the person reports back after a few days.
Replies follow rules written in `www/js/chat.js` and `www/js/answers.js`. There is no online AI service behind them.

## Files

| File | Contents |
|---|---|
| `www/js/data.js` | Industries, departments, positions, habits, proposals. Edit this to add content. |
| `www/js/engine.js` | The simulation: money, hiring, resignations, decisions, time |
| `www/js/chat.js` | Understanding messages and carrying out instructions |
| `www/js/answers.js` | What staff know: answers to questions, by position |
| `www/js/plan.js` | Rooms, furniture positions, walking and finding a way |
| `www/js/world.js`, `models.js` | The 3D office: camera, controls, people, furniture |
| `www/js/office.js` | Drawing faces and the flat map |
| `www/js/app.js`, `store.js` | Screens, buttons, saved sessions |
| `www/vendor/three.js` | [three.js](https://threejs.org) 0.187.0, MIT licence. Rebuild with `npm ci` and `npm run vendor` |
| `tests/` | `npm test` |
