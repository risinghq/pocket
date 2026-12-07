import { models } from 'react-native-executorch';

/** One model the screen can run. Add a row to compare another on the same phone. */
export const candidates = [
  {
    id: 'lraspp',
    label: 'LRASPP',
    model: models.semanticSegmentation.LRASPP_MOBILENET_V3_LARGE.XNNPACK_INT8,
  },
  {
    id: 'deeplab',
    label: 'DeepLab',
    model: models.semanticSegmentation.DEEPLAB_V3_MOBILENET_V3_LARGE.XNNPACK_INT8,
  },
  { id: 'u2netp', label: 'U²-Netp', model: models.semanticSegmentation.U2NETP.XNNPACK_INT8 },
] as const;

export type CandidateId = (typeof candidates)[number]['id'];
