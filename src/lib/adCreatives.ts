/** GoDesi's own "Buy this spot" creatives, one per standard slot shape. */
export const BUY_THIS_SPOT = [
  { src: "/banners/buy-this-spot-970x90.jpg", width: 970, height: 90 },
  { src: "/banners/buy-this-spot-1200x150.jpg", width: 1200, height: 150 },
  { src: "/banners/buy-this-spot-728x90.jpg", width: 728, height: 90 },
  { src: "/banners/buy-this-spot-468x60.jpg", width: 468, height: 60 },
  { src: "/banners/buy-this-spot-320x100.jpg", width: 320, height: 100 },
  { src: "/banners/buy-this-spot-336x280.jpg", width: 336, height: 280 },
  { src: "/banners/buy-this-spot-300x250.jpg", width: 300, height: 250 },
  { src: "/banners/buy-this-spot-300x600.jpg", width: 300, height: 600 },
  { src: "/banners/buy-this-spot-160x600.jpg", width: 160, height: 600 },
  { src: "/banners/buy-this-spot-160x100.jpg", width: 160, height: 100 },
];

/** Every banner size on one sheet, for the advertise page. */
export const BUY_THIS_SPOT_SIZES = "/banners/buy-this-spot-sizes.jpg";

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
