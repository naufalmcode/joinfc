// Saving a file on a phone. Some app-made browsers cannot save a blob: file, so
// a picture is handed over as it is, and a report from the server's own address.

export function saveFile(href: string, name: string, page: Document = document) {
  const a = page.createElement("a");
  a.href = href;
  a.download = name;
  page.body.appendChild(a);
  a.click();
  a.remove();
}

/** A file the server makes. Asks first, so an expired login is not saved as the file. */
export async function saveFromServer(url: string, ask: typeof fetch = fetch, page: Document = document) {
  const res = await ask(url, { method: "HEAD", credentials: "include" });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  saveFile(url, "", page);
}
