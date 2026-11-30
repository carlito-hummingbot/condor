/**
 * The avatar picture a person picks from their own computer: checked, cropped
 * square in the browser and shrunk before it is kept.
 *
 * Showcase only. Nothing is uploaded anywhere: the file is read here, drawn to a
 * canvas and turned into a small data URL that `dashboardHeader` stores in this
 * browser. That is why the size and type limits exist: a stored picture has to
 * fit comfortably in localStorage.
 */

/** The types the panel accepts. No SVG and no GIF: both can carry surprises. */
export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/** The largest file the panel will read, before shrinking. */
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

/** The square the picture is cropped to, and the quality it is stored at. */
const SIZE = 256;
const QUALITY = 0.82;

/** Why a file was refused, in the panel's own words. */
export const AVATAR_TYPE_ERROR = "That file type is not supported. Use a PNG, JPEG or WebP image.";
export const AVATAR_SIZE_ERROR = "That image is over 5 MB. Choose a smaller file.";
export const AVATAR_READ_ERROR = "That image could not be read. Try another file.";

/** True when the file is one the panel will take. */
export function isAcceptableAvatar(file: { type: string; size: number }): string | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) return AVATAR_TYPE_ERROR;
  if (file.size > AVATAR_MAX_BYTES) return AVATAR_SIZE_ERROR;
  return null;
}

/** Load the file into an image element, so the canvas can draw it. */
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(AVATAR_READ_ERROR));
    image.src = url;
  });
}

/**
 * Crop the middle square of the picture, draw it at 256 px and return a small
 * JPEG data URL. Throws one of the messages above when the file will not read.
 */
export async function shrinkAvatar(file: File): Promise<string> {
  const refusal = isAcceptableAvatar(file);
  if (refusal) throw new Error(refusal);

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const side = Math.min(image.width, image.height);
    if (side === 0) throw new Error(AVATAR_READ_ERROR);
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error(AVATAR_READ_ERROR);
    context.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      SIZE,
      SIZE,
    );
    return canvas.toDataURL("image/jpeg", QUALITY);
  } finally {
    URL.revokeObjectURL(url);
  }
}
