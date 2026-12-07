import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { AlphaType, BlendMode, ColorType, Skia, type SkImage } from '@shopify/react-native-skia';
import type { ImageBuffer } from 'react-native-executorch/cv';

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

const PALETTE = ['#e6194b', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#42d4f4', '#f032e6'];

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
    const mask = toImage(instance.mask);
    if (!mask) return;
    const paint = Skia.Paint();
    paint.setColorFilter(
      Skia.ColorFilter.MakeBlend(Skia.Color(PALETTE[index % PALETTE.length]!), BlendMode.SrcIn)
    );
    canvas.drawImage(mask, instance.box.xmin, instance.box.ymin, paint);
    mask.dispose();
  });
  surface.flush();
  const image = surface.makeImageSnapshot();
  surface.dispose();
  return image;
}
