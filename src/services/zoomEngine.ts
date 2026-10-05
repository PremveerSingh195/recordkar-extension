import { ClickEvent, ZoomConfig } from '../types/editor';

export interface ZoomTransform {
  scale: number;
  originX: number; // 0..1 (focal point x)
  originY: number; // 0..1 (focal point y)
  isZoomed: boolean;
}

/**
 * Standard cubic ease-in-out curve
 */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Quintic SmootherStep curve: 6t^5 - 15t^4 + 10t^3.
 * First and second derivatives are zero at both t=0 and t=1.
 * Eliminates motion jerk, abrupt starts, and sudden stops for a buttery-smooth
 * Apple / Screen Studio camera glide.
 */
export function smoothCinematicEase(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c * (c * (c * 6 - 15) + 10);
}

interface ZoomCluster {
  startTime: number;
  endTime: number;
  clicks: ClickEvent[];
}

/**
 * Calculates the current camera zoom scale and focal center (originX, originY)
 * at any given timestamp, replicating the signature Screen Studio / Recordly zoom.
 */
export function calculateZoomAtTime(
  currentTime: number,
  clicks: ClickEvent[] | undefined,
  config: Partial<ZoomConfig>
): ZoomTransform {
  if (!config.enabled || !clicks || clicks.length === 0) {
    return { scale: 1.0, originX: 0.5, originY: 0.5, isZoomed: false };
  }

  const intensity = config.intensity ?? 1.6;
  const holdDuration = config.duration ?? 0.8; // Comfortable post-click focus hold
  const leadInDuration = 0.65; // Buttery-smooth anticipation zoom before click
  const zoomOutDuration = 0.65; // Buttery-smooth return to normal view

  // Filter and sort valid clicks chronologically
  const sortedClicks = clicks
    .filter((c) => typeof c.time === 'number' && !isNaN(c.time))
    .sort((a, b) => a.time - b.time);

  if (sortedClicks.length === 0) {
    return { scale: 1.0, originX: 0.5, originY: 0.5, isZoomed: false };
  }

  // Group nearby or overlapping clicks into a continuous zoom cluster so the camera
  // stays smoothly zoomed and pans between clicks instead of abruptly resetting.
  const clusters: ZoomCluster[] = [];
  for (const click of sortedClicks) {
    const lastCluster = clusters[clusters.length - 1];
    const clickStart = Math.max(0, click.time - leadInDuration);
    const clickEnd = click.time + holdDuration + zoomOutDuration;

    if (lastCluster && clickStart <= lastCluster.endTime - 0.05) {
      lastCluster.clicks.push(click);
      lastCluster.endTime = Math.max(lastCluster.endTime, clickEnd);
    } else {
      clusters.push({
        startTime: clickStart,
        endTime: clickEnd,
        clicks: [click],
      });
    }
  }

  // Find active cluster for current timestamp
  const currentCluster = clusters.find(
    (c) => currentTime >= c.startTime && currentTime <= c.endTime
  );

  if (!currentCluster) {
    return { scale: 1.0, originX: 0.5, originY: 0.5, isZoomed: false };
  }

  const { startTime, endTime, clicks: clusterClicks } = currentCluster;
  const firstClick = clusterClicks[0];
  const lastClick = clusterClicks[clusterClicks.length - 1];
  const firstClickTime = firstClick.time;
  const zoomOutStartTime = lastClick.time + holdDuration;

  let scale = 1.0;
  let originX = 0.5;
  let originY = 0.5;

  if (currentTime < firstClickTime) {
    // Phase 1: Pre-Click Lead-in
    // Camera zooms in BEFORE the click lands so the target area is already focused on click!
    const leadInTime = firstClickTime - startTime;
    const progress = leadInTime > 0
      ? Math.max(0, Math.min(1, (currentTime - startTime) / leadInTime))
      : 1;
    const eased = smoothCinematicEase(progress);

    scale = 1.0 + (intensity - 1.0) * eased;
    originX = 0.5 + (firstClick.x - 0.5) * eased;
    originY = 0.5 + (firstClick.y - 0.5) * eased;
  } else if (currentTime > zoomOutStartTime) {
    // Phase 3: Post-Click Zoom Out
    // After holding focus on the clicked area, gently and smoothly return to normal full-screen view
    const progress = Math.max(0, Math.min(1, (endTime - currentTime) / zoomOutDuration));
    const eased = smoothCinematicEase(progress);

    scale = 1.0 + (intensity - 1.0) * eased;
    originX = 0.5 + (lastClick.x - 0.5) * eased;
    originY = 0.5 + (lastClick.y - 0.5) * eased;
  } else {
    // Phase 2: Fully Zoomed Hold & Multi-Click Panning
    // Locked at full zoom intensity right on the clicked element
    scale = intensity;

    if (clusterClicks.length === 1 || currentTime >= lastClick.time) {
      originX = lastClick.x;
      originY = lastClick.y;
    } else {
      // Find pair of clicks we are currently between
      originX = firstClick.x;
      originY = firstClick.y;

      for (let i = 0; i < clusterClicks.length - 1; i++) {
        const c1 = clusterClicks[i];
        const c2 = clusterClicks[i + 1];

        if (currentTime >= c1.time && currentTime < c2.time) {
          // Pan towards c2 right before c2 occurs so it arrives in focus
          const panLead = Math.min(leadInDuration, Math.max(0.35, (c2.time - c1.time) * 0.75));
          const panStartTime = c2.time - panLead;

          if (currentTime < panStartTime) {
            originX = c1.x;
            originY = c1.y;
          } else {
            const panDur = Math.max(0.001, c2.time - panStartTime);
            const panProgress = Math.max(0, Math.min(1, (currentTime - panStartTime) / panDur));
            const panEased = smoothCinematicEase(panProgress);
            originX = c1.x + (c2.x - c1.x) * panEased;
            originY = c1.y + (c2.y - c1.y) * panEased;
          }
          break;
        }
      }
    }
  }

  // Clamp focal point to ensure the camera never crops outside the video boundaries
  const halfView = 0.5 / scale;
  const clampedX = Math.max(halfView, Math.min(1 - halfView, originX));
  const clampedY = Math.max(halfView, Math.min(1 - halfView, originY));

  return {
    scale,
    originX: clampedX,
    originY: clampedY,
    isZoomed: scale > 1.005,
  };
}
