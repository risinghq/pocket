# Segment

Runs image-segmentation models fully offline on a phone, so we can compare speed
and mask quality on average hardware before building a product on one.

The screen picks a photo from the gallery or camera, runs the selected model and
draws the mask over the photo. "Medir 10 veces" runs one warm-up and ten timed
passes, then shows the median, p90, min and max in milliseconds.

## Models

Each row in [`src/candidates.ts`](src/candidates.ts) is a pre-exported
[react-native-executorch](https://github.com/software-mansion/react-native-executorch)
model, downloaded on first use and cached on the device.

| Model   | Output                      |
| ------- | --------------------------- |
| LRASPP  | 21 Pascal VOC               |
| DeepLab | 21 Pascal VOC               |
| U²-Netp | foreground object           |
| FastSAM | every object, one mask each |
| RF-DETR | COCO objects, one mask each |

The semantic models paint one mask. The instance models return a mask per
object, and the screen paints each in its own colour.

## Running

ExecuTorch ships native code, so Expo Go cannot run it. Make a development build
(`bun run android`), then `bun run dev`. The device needs Android 8 (API 26) or
newer and the new architecture, which the SDK enables by default.

## Why not Cactus Mirage

Mirage is a vision-language model that returns a mask per object it names. It
has no React Native binding, and the only speed figure is the vendor's own. If a
phone test shows these models are too slow or too rough, wrap its C API in an
Expo module behind the same screen and compare.

## Measured on a phone

`scripts/device.sh bench` installs the APK, opens `segment://bench` and prints
this table. Three COCO photos, one warm-up and five timed passes each. Poco X3
NFC (Snapdragon 732G, 6 GB, Android 12, arm64-v8a), CPU through XNNPACK,
2026-12-07.

| Model   | Load s | Median ms (cats / room / bear) | Worst p90 ms |
| ------- | ------ | ------------------------------ | ------------ |
| LRASPP  | 4.2    | 175 / 186 / 169                | 270          |
| DeepLab | 5.0    | 267 / 292 / 307                | 313          |
| U²-Netp | 4.3    | 535 / 513 / 545                | 594          |
| FastSAM | 8.8    | 559 / 627 / 530                | 641          |
| RF-DETR | 22.5   | 1038 / 1058 / 1035             | 1093         |

Load time includes the first-run download. Every model finishes in about a
second or less on an average phone.

## Accuracy on known photos

`scripts/device.sh check` runs each model over the three fixtures, plus any
photo pushed with `device.sh push`, and pulls PNGs of the mask over the photo.
Read by eye, 2026-12-08:

- LRASPP, DeepLab and U²-Netp follow the cats' outlines. LRASPP marks the TV and
  chairs in the room photo but misses the standing person.
- RF-DETR is the most accurate: both cats, the remotes, TV, chairs, person,
  fridge and vase, each its own instance.
- FastSAM finds objects without naming them. It cuts both cats and the remotes
  but also splits off the sofa back and some blanket fragments.

## Live camera

"Cámara en vivo" runs a semantic model on every frame from
`react-native-vision-camera` (640x480, RGBA, rotated to upright) on the frame
thread, and draws the mask over the preview. RF-DETR also goes live, one frame
at a time: the frame thread drops frames while it works, and its masks are
painted on the JS side. FastSAM stays photo-only.

`segment://live?replay=NAME` feeds a photo from the phone's photos folder
through the live path in place of the camera: turned into a landscape sensor
buffer, run by the model, drawn back through the quarter-turn overlay. It exists
because an emulator cannot deliver camera frames to the frame thread. On the
Android emulator, RF-DETR cut out a person in a portrait frame and the mask
followed the hair, shoulders and hands in the preview, 2026-12-08. A real lens
on the phone is not re-checked since. Phone numbers, same phone, read from the
on-screen counter with the camera running, so each model is slower than in the
photo table:

| Model   | Ms per frame | Frames per second |
| ------- | ------------ | ----------------- |
| LRASPP  | 83–273       | 3.5–4.2           |
| DeepLab | 439          | 2.2               |
| U²-Netp | 892          | 1.1               |
| RF-DETR | 1543–1651    | 0.6               |

RF-DETR is the only live model that names objects and people, at about 0.6
frames per second. LRASPP is the only one fast enough to feel live. Camera
frames add copy and conversion cost on top of inference, so the GPU delegate and
a smaller input are the next levers.

## Next

- Re-check the live overlay with a real lens on the phone.
- Compare quantization and input size on a 4–6 GB phone.
- Try the GPU delegate through `react-native-fast-tflite`, aimed at LRASPP and
  FastSAM.
