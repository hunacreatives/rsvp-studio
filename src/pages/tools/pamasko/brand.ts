// The RSVP Studio logotype for pictures drawn on a canvas (the recap, the story), in one colour,
// optionally wearing a little Santa hat for Christmas.

const HAT = "#d0262f";

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

/** The RSVP Studio logotype in one colour. */
export async function logo(color: string): Promise<HTMLCanvasElement | null> {
  const img = await loadImage("/brand/logotype-dark.png");
  if (!img) return null;
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/** The logotype, with a little Santa hat on the R (dropping in from `drop` px above). */
export function logoWithHat(ctx: CanvasRenderingContext2D, logo: HTMLCanvasElement, cx: number, y: number, width: number, hat = true, drop = 0, hatAlpha = 1) {
  const h = (width * logo.height) / logo.width;
  const x = cx - width / 2;
  ctx.drawImage(logo, x, y, width, h);
  if (!hat || hatAlpha <= 0) return h;
  const k = width / 2066;
  // over the top of the R (its top sits at ~195 in the 2066-wide logo)
  const hx = x + 170 * k, hy = y + 205 * k - drop;
  ctx.save();
  ctx.globalAlpha *= hatAlpha;
  ctx.translate(hx, hy);
  ctx.rotate(-0.28);
  ctx.scale(k, k);
  ctx.fillStyle = HAT;
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.bezierCurveTo(-120, -170, 40, -250, 190, -170);
  ctx.bezierCurveTo(120, -150, 90, -90, 150, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(-175, -28, 350, 70, 35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(200, -165, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return h;
}

