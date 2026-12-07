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

| Model   | Output            |
| ------- | ----------------- |
| LRASPP  | 21 Pascal VOC     |
| DeepLab | 21 Pascal VOC     |
| U²-Netp | foreground object |

## Running

ExecuTorch ships native code, so Expo Go cannot run it. Make a development build
(`bun run android`), then `bun run dev`. The device needs Android 8 (API 26) or
newer and the new architecture, which the SDK enables by default.

## Why not Cactus Mirage

Mirage is a vision-language model that returns a mask per object it names. It
has no React Native binding, and the only speed figure is the vendor's own. If a
phone test shows these models are too slow or too rough, wrap its C API in an
Expo module behind the same screen and compare.

## Next

- Instance segmentation (YOLO26-nano-seg, FastSAM) beside the semantic models.
- Compare quantization and input size on a 4–6 GB phone.
- Try the GPU delegate through `react-native-fast-tflite`.
