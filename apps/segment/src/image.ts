import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import {
  AlphaType,
  ColorType,
  matchFont,
  PaintStyle,
  Skia,
  type SkImage,
} from '@shopify/react-native-skia';
import type { ImageBuffer } from 'react-native-executorch/cv';
import type { Found } from './mirage';

/** Photos shrink to this width first. Segmentation cost grows with pixels, and the models resize anyway. */
const MAX_WIDTH = 1024;

/** Returns the chosen photo as a Skia image, or undefined when the person cancels or denies access. */
export async function pickPhoto(source: 'library' | 'camera'): Promise<SkImage | undefined> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return undefined;

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const picked =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = picked.assets?.[0];
  if (picked.canceled || !asset) return undefined;

  const context = ImageManipulator.manipulate(asset.uri);
  const resized = await context.resize({ width: MAX_WIDTH }).renderAsync();
  const saved = await resized.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
  const data = await Skia.Data.fromURI(saved.uri);
  return Skia.Image.MakeImageFromEncoded(data) ?? undefined;
}

/** The raw RGBA pixels the vision pipelines take. */
export function toBuffer(image: SkImage): ImageBuffer {
  const pixels = image.readPixels();
  if (!(pixels instanceof Uint8Array))
    throw new Error('No se pudieron leer los píxeles de la foto.');
  return {
    data: pixels,
    width: image.width(),
    height: image.height(),
    format: 'rgba',
    layout: 'hwc',
  };
}

/** Wraps a pipeline's RGBA output for drawing. The caller disposes the result. */
export function toImage(buffer: ImageBuffer): SkImage | null {
  if (buffer.format !== 'rgba' || buffer.width <= 0 || buffer.height <= 0) return null;
  return Skia.Image.MakeImage(
    {
      width: buffer.width,
      height: buffer.height,
      colorType: ColorType.RGBA_8888,
      alphaType: AlphaType.Premul,
    },
    Skia.Data.fromBytes(buffer.data),
    buffer.width * 4
  );
}

/**
 * What a back camera hands the frame thread for a portrait scene: the scene turned a
 * quarter counter-clockwise into a landscape buffer, so the preview turns it back clockwise.
 * Lets the live path run on a still or a video frame without a camera.
 */
export function sensorFrame(
  scene: SkImage,
  width: number,
  height: number
): ImageBuffer | undefined {
  const surface = Skia.Surface.MakeOffscreen(width, height);
  if (!surface) return undefined;
  const canvas = surface.getCanvas();
  canvas.translate(0, height);
  canvas.rotate(-90, 0, 0);
  canvas.drawImageRect(
    scene,
    Skia.XYWHRect(0, 0, scene.width(), scene.height()),
    Skia.XYWHRect(0, 0, height, width),
    Skia.Paint()
  );
  surface.flush();
  const snapshot = surface.makeImageSnapshot();
  const buffer = toBuffer(snapshot);
  snapshot.dispose();
  surface.dispose();
  return buffer;
}

const LABEL_SIZE = 22;

const PALETTE = ['#e6194b', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#42d4f4', '#f032e6'];

/** Turns a one-byte-per-pixel instance mask into an image of `color` where the mask is set. */
function tint(mask: ImageBuffer, color: string): SkImage | null {
  if (mask.format !== 'gray' || mask.width <= 0 || mask.height <= 0) return null;
  const [red, green, blue] = Skia.Color(color);
  const pixels = new Uint8Array(mask.width * mask.height * 4);
  for (let i = 0; i < mask.data.length; i++) {
    if (!mask.data[i]) continue;
    pixels[i * 4] = red! * 255;
    pixels[i * 4 + 1] = green! * 255;
    pixels[i * 4 + 2] = blue! * 255;
    pixels[i * 4 + 3] = 255;
  }
  return toImage({
    data: pixels,
    width: mask.width,
    height: mask.height,
    format: 'rgba',
    layout: 'hwc',
  });
}

/** Paints each named object's polygon, filled and outlined in its own colour, on a transparent canvas. */
export function composeFound(
  width: number,
  height: number,
  found: readonly Found[]
): SkImage | undefined {
  const surface = Skia.Surface.MakeOffscreen(width, height);
  if (!surface) return undefined;
  const canvas = surface.getCanvas();
  found.forEach((object, index) => {
    if (object.polygon.length < 3) return;
    const builder = Skia.PathBuilder.Make();
    object.polygon.forEach(([x, y], i) => {
      if (i === 0) builder.moveTo(x * width, y * height);
      else builder.lineTo(x * width, y * height);
    });
    const path = builder.close().detach();

    const color = Skia.Color(PALETTE[index % PALETTE.length]!);

    const fill = Skia.Paint();
    fill.setColor(color);
    fill.setAlphaf(0.6);
    canvas.drawPath(path, fill);

    const line = Skia.Paint();
    line.setColor(color);
    line.setStyle(PaintStyle.Stroke);
    line.setStrokeWidth(3);
    canvas.drawPath(path, line);

    const label = Number.isFinite(object.score)
      ? `${object.name} ${Math.round(object.score * 100)}`
      : object.name;
    const x = Math.max(4, object.box[0] * width);
    const y = Math.max(LABEL_SIZE + 4, object.box[1] * height + LABEL_SIZE);

    const backing = Skia.Paint();
    backing.setColor(Skia.Color('#000000'));
    backing.setAlphaf(0.7);
    canvas.drawRect(
      Skia.XYWHRect(x - 3, y - LABEL_SIZE, label.length * LABEL_SIZE * 0.55 + 6, LABEL_SIZE + 6),
      backing
    );

    const text = Skia.Paint();
    text.setColor(Skia.Color('#ffffff'));
    canvas.drawText(
      label,
      x,
      y,
      text,
      matchFont({ fontFamily: 'sans-serif', fontSize: LABEL_SIZE })
    );
  });
  surface.flush();
  const snapshot = surface.makeImageSnapshot();
  const image = snapshot.makeNonTextureImage();
  snapshot.dispose();
  surface.dispose();
  return image ?? undefined;
}

/** One instance: its box corner in photo pixels and the mask cropped to that box. */
export type Instance = {
  readonly box: { readonly xmin: number; readonly ymin: number };
  readonly mask: ImageBuffer;
};

/** Paints each mask at its box in its own colour on a transparent canvas the size of the photo. */
export function composeInstances(
  width: number,
  height: number,
  instances: readonly Instance[]
): SkImage | undefined {
  const surface = Skia.Surface.MakeOffscreen(width, height);
  if (!surface) return undefined;
  const canvas = surface.getCanvas();
  instances.forEach((instance, index) => {
    const mask = tint(instance.mask, PALETTE[index % PALETTE.length]!);
    if (!mask) return;
    // FastSAM returns full-photo masks. A mask smaller than the photo is cropped to its box.
    const whole = instance.mask.width === width && instance.mask.height === height;
    canvas.drawImage(mask, whole ? 0 : instance.box.xmin, whole ? 0 : instance.box.ymin);
    mask.dispose();
  });
  surface.flush();
  // The snapshot is a texture owned by the offscreen surface's GL context. The on-screen
  // canvas draws nothing from it once the surface is gone, so detach it into pixels first.
  const snapshot = surface.makeImageSnapshot();
  const image = snapshot.makeNonTextureImage();
  snapshot.dispose();
  surface.dispose();
  return image ?? undefined;
}
