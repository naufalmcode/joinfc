/** The chosen file as a picture, or null when it is none. It stays in the browser, and so does its address, which the small previews use. */
export function readImage(file: File | undefined): Promise<HTMLImageElement | null> {
  return file ? loadImage(URL.createObjectURL(file)) : Promise.resolve(null);
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}
