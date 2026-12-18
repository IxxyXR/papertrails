# Papertrails

[Play the original desktop version](https://xikhar.github.io/papertrails/)

## WebXR

Open this fork over HTTPS in a headset browser that supports immersive VR. Choose **Enter VR** and look down at the book. The traveller stands about 10 cm tall and the book moves with them.

- Move either thumbstick to walk relative to your headset.
- Point at the page and press the trigger to walk to the gold ring. Moving the stick cancels the destination.
- Exit through the headset menu to resume desktop play. The atlas map and camera presets are available on desktop.

For local development, run `npm ci` and `npm run dev`. Use localhost on the same device or serve the build from `npm run build` over HTTPS for a separate headset. Try `?quality=low` on slower devices.

<img src="screenshots/hero.png" alt="Papertrails — a traveller exploring the paper world" width="100%">

<img src="screenshots/village.png" alt="Papertrails — the paper village by day" width="100%">

<img src="screenshots/village-night.png" alt="Papertrails — the village illuminated at night" width="100%">
