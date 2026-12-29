export type SpotlightShape = 'circle' | 'roundedRect';

export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

interface TooltipSize {
  width: number;
  height: number;
}

interface TooltipLayout {
  x: number;
  y: number;
  width: number;
  placement: 'below' | 'above';
  arrowX: number;
}

const TOOLTIP_MARGIN = 16;
const TOOLTIP_GAP = 12;
const TOOLTIP_MAX_WIDTH = 320;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

export function normalizeSpotlightRect(
  rect: SpotlightRect,
  viewport: ViewportSize
): SpotlightRect {
  const viewportWidth = Math.max(0, viewport.width);
  const viewportHeight = Math.max(0, viewport.height);
  const width = clamp(rect.width, 0, viewportWidth);
  const height = clamp(rect.height, 0, viewportHeight);

  return {
    x: clamp(rect.x, 0, Math.max(0, viewportWidth - width)),
    y: clamp(rect.y, 0, Math.max(0, viewportHeight - height)),
    width,
    height,
  };
}

export function buildSpotlightPath(
  viewport: ViewportSize,
  target: SpotlightRect | null,
  shape: SpotlightShape
): string {
  const outer = `M0 0 H${viewport.width} V${viewport.height} H0 Z`;
  if (!target || target.width <= 0 || target.height <= 0) return outer;

  if (shape === 'circle') {
    const radius = Math.min(target.width, target.height) / 2 + 8;
    const centerX = target.x + target.width / 2;
    const centerY = target.y + target.height / 2;
    const left = centerX - radius;
    const diameter = radius * 2;

    return `${outer} M${left} ${centerY} a${radius} ${radius} 0 1 0 ${diameter} 0 a${radius} ${radius} 0 1 0 -${diameter} 0 Z`;
  }

  const radius = Math.min(12, target.width / 2, target.height / 2);
  const right = target.x + target.width;
  const bottom = target.y + target.height;

  return `${outer} M${target.x + radius} ${target.y} H${right - radius} Q${right} ${target.y} ${right} ${target.y + radius} V${bottom - radius} Q${right} ${bottom} ${right - radius} ${bottom} H${target.x + radius} Q${target.x} ${bottom} ${target.x} ${bottom - radius} V${target.y + radius} Q${target.x} ${target.y} ${target.x + radius} ${target.y} Z`;
}

export function getTooltipLayout(
  viewport: ViewportSize,
  target: SpotlightRect | null,
  tooltipSize: TooltipSize,
  preferredPlacement?: 'above' | 'below'
): TooltipLayout {
  if (viewport.width <= 0 || viewport.height <= 0) {
    return { x: 0, y: 0, width: 0, placement: 'below', arrowX: 0 };
  }

  const width = Math.min(
    TOOLTIP_MAX_WIDTH,
    Math.max(0, viewport.width - TOOLTIP_MARGIN * 2)
  );
  const height = Math.max(0, tooltipSize.height);

  if (!target) {
    return {
      x: TOOLTIP_MARGIN,
      y: clamp(
        (viewport.height - height) / 2,
        TOOLTIP_MARGIN,
        Math.max(TOOLTIP_MARGIN, viewport.height - height - TOOLTIP_MARGIN)
      ),
      width,
      placement: 'below',
      arrowX: width / 2,
    };
  }

  const normalizedTarget = normalizeSpotlightRect(target, viewport);
  const targetCenterX = normalizedTarget.x + normalizedTarget.width / 2;
  const x = clamp(
    targetCenterX - width / 2,
    TOOLTIP_MARGIN,
    Math.max(TOOLTIP_MARGIN, viewport.width - width - TOOLTIP_MARGIN)
  );
  const belowY = normalizedTarget.y + normalizedTarget.height + TOOLTIP_GAP;
  const aboveY = normalizedTarget.y - height - TOOLTIP_GAP;
  const fitsBelow = belowY + height <= viewport.height - TOOLTIP_MARGIN;
  const placement = preferredPlacement ?? (fitsBelow ? 'below' : 'above');
  const preferredY = placement === 'below' ? belowY : aboveY;

  return {
    x,
    y: clamp(
      preferredY,
      TOOLTIP_MARGIN,
      Math.max(TOOLTIP_MARGIN, viewport.height - height - TOOLTIP_MARGIN)
    ),
    width,
    placement,
    arrowX: clamp(targetCenterX - x, TOOLTIP_MARGIN, width - TOOLTIP_MARGIN),
  };
}
