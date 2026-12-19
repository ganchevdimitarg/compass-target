# Compass Target

Stand where you are, set an angle (compass or typed) and a distance in metres, and the page opens Google Maps with a pin at the end point. Your blue dot in Google Maps is you; the pin does not move. Android + Chrome only.

## Put it online (needed for GPS and compass: they only work over HTTPS)

1. Create a new repository on GitHub (public is fine) and push this folder to it.
2. In the repository: Settings, then Pages, then "Deploy from a branch", branch `main`, folder `/ (root)`, Save.
3. After a minute the page is at `https://<your-user>.github.io/<repository>/`.

## Install it on your phone (one time, with signal)

1. Open that link in Chrome on your Android phone and allow Location when asked.
2. Chrome menu (three dots), then "Add to Home screen" (or "Install app").
3. Open Google Maps, tap your profile picture, then "Offline maps", and download the area where you will work.

## Check that it works offline

1. Open the installed app once with signal.
2. Switch on airplane mode (then switch GPS back on) and open the app again. It should load and show the angle.
3. Type a distance and tap "Show on map". Google Maps should open with a pin. If the pin does not show without signal, the offline map area is missing.

## Updating

After you change files and push them, open the app twice: the first open downloads the new files in the background, the second runs them.

## Accuracy

Phone compasses are often 5 degrees or more off, and worse near metal, cars and buildings. At 30 m, 5 degrees is about 2.6 m sideways. If the angle looks wrong, type it instead. The compass angle is corrected from magnetic to true north with the World Magnetic Model 2025 (valid until the end of 2029).

## Development

`node --test tests/*.test.js` runs the tests (Node 20 or newer). No dependencies.
