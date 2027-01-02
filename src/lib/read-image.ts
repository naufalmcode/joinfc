/** The chosen file as a picture, or null when it is none. It stays in the browser. */
export function readImage(file: File | undefined): Promise<HTMLImageElement | null> {
  return file ? loadImage(URL.createObjectURL(file), true) : Promise.resolve(null);
}

export function loadImage(src: string, revoke = false): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const done = (image: HTMLImageElement | null) => {
      if (revoke) URL.revokeObjectURL(src);
      resolve(image);
    };
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = src;
  });
}
