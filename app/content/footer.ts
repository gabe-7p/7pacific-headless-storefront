import { shopifyVideo } from '~/lib/shopifyFiles';

/**
 * The footer's background loop: a sled push, graded and cut to loop (silent,
 * 21:9). 480p is the only rendition Files made (the upload is 548px tall), and
 * it is enough: the shader reads about one video pixel per 2px dot.
 */
export const FOOTER_LOOP = {
  src: shopifyVideo('725268c4920c497c818d6143e95cb625', 'SD-480p-1.5Mbps-107167978'),
};
