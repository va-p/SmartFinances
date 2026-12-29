import {
  buildSpotlightPath,
  getTooltipLayout,
  normalizeSpotlightRect,
} from '@screens/RegisterTransaction/components/SpotlightWalkthrough/geometry';

describe('spotlightGeometry', () => {
  it('ONB-25 builds an even-odd circular cutout at the measured category target', () => {
    expect(
      buildSpotlightPath(
        { width: 360, height: 640 },
        { x: 20, y: 100, width: 60, height: 60 },
        'circle'
      )
    ).toBe(
      'M0 0 H360 V640 H0 Z M12 130 a38 38 0 1 0 76 0 a38 38 0 1 0 -76 0 Z'
    );
  });

  it('ONB-25 builds a rounded-rectangle cutout for regular targets', () => {
    expect(
      buildSpotlightPath(
        { width: 360, height: 640 },
        { x: 0, y: 100, width: 300, height: 160 },
        'roundedRect'
      )
    ).toBe(
      'M0 0 H360 V640 H0 Z M12 100 H288 Q300 100 300 112 V248 Q300 260 288 260 H12 Q0 260 0 248 V112 Q0 100 12 100 Z'
    );
  });

  it('ONB-26 clamps an oversized off-screen target to the viewport', () => {
    expect(
      normalizeSpotlightRect(
        { x: -20, y: -50, width: 500, height: 800 },
        { width: 360, height: 640 }
      )
    ).toEqual({ x: 0, y: 0, width: 360, height: 640 });
  });

  it('ONB-26 keeps a zero measurement safe at the viewport origin', () => {
    expect(
      normalizeSpotlightRect(
        { x: -10, y: -10, width: 0, height: 0 },
        { width: 360, height: 640 }
      )
    ).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });

  it('ONB-26 places the tooltip below a target with sufficient space', () => {
    expect(
      getTooltipLayout(
        { width: 360, height: 640 },
        { x: 100, y: 100, width: 100, height: 50 },
        { width: 300, height: 180 }
      )
    ).toEqual({
      x: 16,
      y: 162,
      width: 320,
      placement: 'below',
      arrowX: 134,
    });
  });

  it('ONB-26 places the tooltip above a target near the bottom', () => {
    expect(
      getTooltipLayout(
        { width: 360, height: 640 },
        { x: 100, y: 500, width: 100, height: 50 },
        { width: 300, height: 180 }
      )
    ).toEqual({
      x: 16,
      y: 308,
      width: 320,
      placement: 'above',
      arrowX: 134,
    });
  });

  it('ONB-26 clamps the tooltip and arrow to a narrow viewport', () => {
    expect(
      getTooltipLayout(
        { width: 320, height: 640 },
        { x: 300, y: 100, width: 50, height: 50 },
        { width: 400, height: 180 }
      )
    ).toEqual({
      x: 16,
      y: 162,
      width: 288,
      placement: 'below',
      arrowX: 272,
    });
  });

  it('ONB-26 uses the viewport width before the tooltip has been measured', () => {
    expect(
      getTooltipLayout(
        { width: 360, height: 640 },
        { x: 100, y: 100, width: 100, height: 50 },
        { width: 0, height: 0 }
      )
    ).toEqual({
      x: 16,
      y: 162,
      width: 320,
      placement: 'below',
      arrowX: 134,
    });
  });

  it('ONB-26 honors an above preference even when below space exists', () => {
    expect(
      getTooltipLayout(
        { width: 360, height: 640 },
        { x: 100, y: 300, width: 100, height: 50 },
        { width: 300, height: 100 },
        'above'
      )
    ).toEqual({
      x: 16,
      y: 188,
      width: 320,
      placement: 'above',
      arrowX: 134,
    });
  });

  it('ONB-26 keeps controls centered without a target and safe at a zero viewport', () => {
    expect(
      getTooltipLayout(
        { width: 360, height: 640 },
        null,
        { width: 300, height: 180 }
      )
    ).toEqual({
      x: 16,
      y: 230,
      width: 320,
      placement: 'below',
      arrowX: 160,
    });

    expect(
      getTooltipLayout(
        { width: 0, height: 0 },
        null,
        { width: 300, height: 180 }
      )
    ).toEqual({ x: 0, y: 0, width: 0, placement: 'below', arrowX: 0 });
  });
});
