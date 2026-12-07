import { Skia, type SkImage } from '@shopify/react-native-skia';
import { Asset } from 'expo-asset';

/**
 * The photos every model is timed on, so numbers compare across models and
 * phones. COCO val2017 images (CC BY 2.0 on Flickr); see assets/bench/README.md.
 */
const sources = [
  { name: 'cats', module: require('../assets/bench/000000039769.jpg') as number },
  { name: 'room', module: require('../assets/bench/000000000139.jpg') as number },
  { name: 'bear', module: require('../assets/bench/000000000285.jpg') as number },
];

export type Fixture = { name: string; image: SkImage };

export async function loadFixtures(): Promise<Fixture[]> {
  return Promise.all(
    sources.map(async ({ name, module }) => {
      const asset = await Asset.fromModule(module).downloadAsync();
      const data = await Skia.Data.fromURI(asset.localUri ?? asset.uri);
      const image = Skia.Image.MakeImageFromEncoded(data);
      if (!image) throw new Error(`No se pudo leer la imagen ${name}.`);
      return { name, image };
    })
  );
}
