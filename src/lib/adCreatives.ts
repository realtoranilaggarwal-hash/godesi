/** GoDesi's own "Buy this spot" creatives, one per standard slot shape. */
export const BUY_THIS_SPOT = [
  { src: "/godesi-art/spot-strip-xl.jpg", width: 970, height: 90 },
  { src: "/godesi-art/spot-hero-wide.jpg", width: 1200, height: 150 },
  { src: "/godesi-art/spot-strip-lg.jpg", width: 728, height: 90 },
  { src: "/godesi-art/spot-strip-md.jpg", width: 468, height: 60 },
  { src: "/godesi-art/spot-strip-sm.jpg", width: 320, height: 100 },
  { src: "/godesi-art/spot-box-lg.jpg", width: 336, height: 280 },
  { src: "/godesi-art/spot-box-md.jpg", width: 300, height: 250 },
  { src: "/godesi-art/spot-tall-lg.jpg", width: 300, height: 600 },
  { src: "/godesi-art/spot-tall-sm.jpg", width: 160, height: 600 },
  { src: "/godesi-art/spot-tile.jpg", width: 160, height: 100 },
];

/** Every banner size on one sheet, for the advertise page. */
export const BUY_THIS_SPOT_SIZES = "/godesi-art/spot-sizes.jpg";

/** The creative closest in shape to the slot, if one is within 10%. */
export function buyThisSpotFor(width: number, height: number) {
  const ratio = width / height;
  let best: (typeof BUY_THIS_SPOT)[number] | undefined;
  let bestOff = 0.1;
  for (const creative of BUY_THIS_SPOT) {
    const off = Math.abs(creative.width / creative.height - ratio) / ratio;
    if (off < bestOff) {
      best = creative;
      bestOff = off;
    }
  }
  return best;
}
