import type { SkinFace, SkinPart } from './skin';

/**
 * Second skin layer (hat, jacket, sleeves, pants) uses the same face layout
 * in the lower half of the 64 x 64 atlas. Transparent pixels show the base
 * layer below.
 */
export const SKIN_LAYER2_FACES: Record<SkinPart, Record<SkinFace, [number, number]>> = {
  head: {
    front: [40, 8],
    back: [56, 8],
    right: [48, 8],
    left: [32, 8],
    top: [40, 0],
    bottom: [48, 0],
  },
  body: {
    front: [20, 36],
    back: [32, 36],
    right: [28, 36],
    left: [16, 36],
    top: [20, 32],
    bottom: [28, 32],
  },
  armR: {
    front: [44, 36],
    back: [52, 36],
    right: [48, 36],
    left: [40, 36],
    top: [44, 32],
    bottom: [48, 32],
  },
  armL: {
    front: [52, 52],
    back: [60, 52],
    right: [56, 52],
    left: [48, 52],
    top: [52, 48],
    bottom: [56, 48],
  },
  legR: {
    front: [4, 36],
    back: [12, 36],
    right: [8, 36],
    left: [0, 36],
    top: [4, 32],
    bottom: [8, 32],
  },
  legL: {
    front: [4, 52],
    back: [12, 52],
    right: [8, 52],
    left: [0, 52],
    top: [4, 48],
    bottom: [8, 48],
  },
};

export const SLIM_LAYER2_FACES: Record<SkinPart, Record<SkinFace, [number, number]>> = {
  ...SKIN_LAYER2_FACES,
  armR: {
    front: [44, 36],
    back: [51, 36],
    right: [47, 36],
    left: [40, 36],
    top: [44, 32],
    bottom: [47, 32],
  },
  armL: {
    front: [52, 52],
    back: [59, 52],
    right: [55, 52],
    left: [48, 52],
    top: [52, 48],
    bottom: [55, 48],
  },
};
