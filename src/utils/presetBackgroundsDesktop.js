import image0 from '../assets/backgrounds/bg-image-n01.webp?no-inline';
import thumb0 from '../assets/backgrounds/bg-thumb-n01.webp?no-inline';
import image1 from '../assets/backgrounds/bg-image-n02.webp?no-inline';
import thumb1 from '../assets/backgrounds/bg-thumb-n02.webp?no-inline';
import image2 from '../assets/backgrounds/bg-image-n03.webp?no-inline';
import thumb2 from '../assets/backgrounds/bg-thumb-n03.webp?no-inline';

// Desktop builds only bundle project-generated preset backgrounds (n01-n03).
// Legacy projects referencing Web-only u01-u22 keys fall back to code-native
// gradients via normalizeBackgroundKey in backgroundConfig.js.
export const PRESET_BACKGROUNDS = Object.freeze([
    { key: 'image_n01_v1', label: '晨雾山脉', group: 'nature', assetUrl: image0, thumbnailUrl: thumb0, width: 1536, height: 1024, type: 'preset-image', category: 'image', fill: null },
    { key: 'image_n02_v1', label: '静谧海岸', group: 'nature', assetUrl: image1, thumbnailUrl: thumb1, width: 1536, height: 1024, type: 'preset-image', category: 'image', fill: null },
    { key: 'image_n03_v1', label: '柔金沙丘', group: 'nature', assetUrl: image2, thumbnailUrl: thumb2, width: 1536, height: 1024, type: 'preset-image', category: 'image', fill: null },
]);

export const QUICK_PRESET_BACKGROUNDS = PRESET_BACKGROUNDS.slice(0, 6);
