import { ShaderChunk } from 'three';
import { describe, expect, it } from 'vitest';

import { sharpTransmissionChunk } from './acrylicMaterial';

describe('sharpTransmissionChunk', () => {
  it('reads the transmission buffer at full resolution, without the bicubic blur', () => {
    const chunk = sharpTransmissionChunk();
    expect(chunk).toContain('return textureLod( transmissionSamplerMap, fragCoord.xy, 0.0 );');
    expect(chunk).not.toContain('return textureBicubic( transmissionSamplerMap');
    // Only the read changes; the rest of three's chunk is untouched.
    expect(chunk.length).toBeLessThan(ShaderChunk.transmission_pars_fragment.length);
    expect(chunk).toContain('vec4 getIBLVolumeRefraction(');
  });

  it('fails loudly when a three upgrade changes the line it patches', () => {
    expect(() => sharpTransmissionChunk('vec4 getTransmissionSample() {}')).toThrow(
      /acrylicMaterial/
    );
  });
});
