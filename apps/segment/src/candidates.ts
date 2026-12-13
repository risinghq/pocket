import { models } from 'react-native-executorch';

/** One model the screen can run. Add a row to compare another on the same phone. */
export const candidates = [
  {
    id: 'lraspp',
    kind: 'semantic',
    label: 'LRASPP',
    model: models.semanticSegmentation.LRASPP_MOBILENET_V3_LARGE.XNNPACK_INT8,
  },
  {
    id: 'deeplab',
    kind: 'semantic',
    label: 'DeepLab',
    model: models.semanticSegmentation.DEEPLAB_V3_MOBILENET_V3_LARGE.XNNPACK_INT8,
  },
  {
    id: 'u2netp',
    kind: 'semantic',
    label: 'U²-Netp',
    model: models.semanticSegmentation.U2NETP.XNNPACK_INT8,
  },
  {
    id: 'fastsam',
    kind: 'instance',
    label: 'FastSAM',
    model: models.instanceSegmentation.FASTSAM.S.XNNPACK_INT8,
  },
  {
    id: 'rfdetr',
    kind: 'instance',
    label: 'RF-DETR',
    model: models.instanceSegmentation.RFDETR_NANO.XNNPACK_INT8,
  },
  { id: 'mirage', kind: 'mirage', label: 'Mirage' },
] as const;

export type Candidate = (typeof candidates)[number];
export type CandidateId = Candidate['id'];
export type SemanticCandidate = Extract<Candidate, { kind: 'semantic' }>;
export type InstanceCandidate = Extract<Candidate, { kind: 'instance' }>;

/** The models that fit live camera use: one mask layer, no per-object composition. */
export const semanticCandidates = candidates.filter(
  (c): c is SemanticCandidate => c.kind === 'semantic'
);
