import { openDB } from "idb";
import type { Envelope, PersonalData } from "../../shared/types";
let database: ReturnType<typeof openDB> | undefined;
const db = () =>
  (database ??= openDB("strikeops-local", 1, {
    upgrade(d) {
      d.createObjectStore("personal");
      d.createObjectStore("feeds");
      d.createObjectStore("files");
    },
  }));
export const storage = {
  async personal(): Promise<PersonalData | undefined> {
    return (await db()).get("personal", "state");
  },
  async save(data: PersonalData) {
    return (await db()).put("personal", data, "state");
  },
  async feed<T>(key: string): Promise<Envelope<T> | undefined> {
    return (await db()).get("feeds", key);
  },
  async saveFeed<T>(key: string, value: Envelope<T>) {
    return (await db()).put("feeds", value, key);
  },
  async feeds(): Promise<{ key: string; value: Envelope<unknown> }[]> {
    const d = await db();
    const keys = await d.getAllKeys("feeds");
    return Promise.all(
      keys.map(async (key) => ({
        key: String(key),
        value: await d.get("feeds", key),
      })),
    );
  },
  async deleteFeed(key: string) {
    return (await db()).delete("feeds", key);
  },
  async clearFeeds() {
    return (await db()).clear("feeds");
  },
  async file(
    file: Blob,
    name: string,
    kind: "reference" | "photo" = "reference",
  ) {
    if (file.size > 20 * 1024 * 1024)
      throw new Error("Files must be smaller than 20 MB.");
    const id = crypto.randomUUID();
    const bytes = await file.arrayBuffer();
    await (
      await db()
    ).put(
      "files",
      { id, name, kind, bytes, type: file.type, at: new Date().toISOString() },
      id,
    );
    return id;
  },
  async files(): Promise<StoredFile[]> {
    const rows = await (await db()).getAll("files");
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      kind: r.kind,
      at: r.at,
      blob:
        r.blob instanceof Blob ? r.blob : new Blob([r.bytes], { type: r.type }),
    }));
  },
  async deleteFile(id: string) {
    return (await db()).delete("files", id);
  },
  async clear() {
    const d = await db();
    const tx = d.transaction(["personal", "feeds", "files"], "readwrite");
    await Promise.all([
      tx.objectStore("personal").clear(),
      tx.objectStore("feeds").clear(),
      tx.objectStore("files").clear(),
    ]);
    await tx.done;
  },
};
export interface StoredFile {
  id: string;
  name: string;
  kind: "reference" | "photo";
  blob: Blob;
  at: string;
}
export async function exportAll(personal: PersonalData) {
  const files = await storage.files();
  const encoded = await Promise.all(
    files.map(async ({ blob, ...meta }) => ({
      ...meta,
      type: blob.type,
      data: await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = reject;
        r.readAsDataURL(blob);
      }),
    })),
  );
  download(
    JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        personal,
        files: encoded,
      },
      null,
      2,
    ),
    "strikeops-personal-export.json",
    "application/json",
  );
}
export function download(
  content: string | Blob,
  name: string,
  type = "text/plain",
) {
  const url = URL.createObjectURL(
    content instanceof Blob ? content : new Blob([content], { type }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const csvCell = (s: string) =>
  `"${s.replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""')}"`;
