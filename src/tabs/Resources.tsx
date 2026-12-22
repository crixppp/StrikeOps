import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FileText,
  FolderOpen,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { resources } from "../lib/resources";
import { useApp } from "../lib/context";
import { storage, type StoredFile } from "../lib/storage";
import { LocalFile } from "../components/LocalFile";
import { Sheet } from "../components/Sheet";
export default function Resources() {
  const { data, update, notify } = useApp();
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState(""),
    [add, setAdd] = useState(false),
    [files, setFiles] = useState<StoredFile[]>([]),
    [busy, setBusy] = useState(false);
  const reload = () =>
    storage
      .files()
      .then(setFiles)
      .catch(() => notify("Local reference files could not be read."));
  useEffect(() => {
    void reload();
  }, []);
  const all = [...resources, ...data.customResources];
  const favourites = data.favouriteResources
    .map((id) => all.find((r) => r.id === id))
    .filter((r): r is (typeof all)[number] => !!r);
  const list = (category === "Favourites" ? favourites : all).filter(
    (r) =>
      (!category || category === "Favourites" || r.category === category) &&
      `${r.name} ${r.description}`.toLowerCase().includes(query.toLowerCase()),
  );
  const move = (id: string, offset: number) =>
    update((d) => {
      const f = [...d.favouriteResources],
        index = f.indexOf(id),
        next = index + offset;
      if (next < 0 || next >= f.length) return d;
      [f[index], f[next]] = [f[next], f[index]];
      return { ...d, favouriteResources: f };
    });
  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Trusted links · Personal references</div>
          <h1>Resources</h1>
          <p>The things you need, within reach.</p>
        </div>
        <button
          className="icon-button bordered"
          aria-label="Add custom resource"
          onClick={() => setAdd(true)}
        >
          <Plus size={20} />
        </button>
      </div>
      <label className="search-field">
        <Search size={18} />
        <input
          aria-label="Search resources"
          placeholder="Search resources"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="chips">
        {[
          "",
          "Favourites",
          "Public information",
          "Weather",
          "Mapping",
          "Member systems",
          ...(data.customResources.length ? ["Personal"] : []),
        ].map((c) => (
          <button
            className={category === c ? "selected" : ""}
            onClick={() => setCategory(c)}
            key={c}
          >
            {c || "All resources"}
          </button>
        ))}
      </div>
      <div className="resource-grid">
        {list.map((r) => (
          <article className="resource-card" key={r.id}>
            <div className="row between">
              <span className="resource-category">{r.category}</span>
              <button
                className="icon-button"
                aria-label={`${data.favouriteResources.includes(r.id) ? "Unfavourite" : "Favourite"} ${r.name}`}
                onClick={() =>
                  update((d) => ({
                    ...d,
                    favouriteResources: d.favouriteResources.includes(r.id)
                      ? d.favouriteResources.filter((x) => x !== r.id)
                      : [...d.favouriteResources, r.id],
                  }))
                }
              >
                <Star
                  size={18}
                  fill={
                    data.favouriteResources.includes(r.id)
                      ? "currentColor"
                      : "none"
                  }
                />
              </button>
            </div>
            <a
              className="resource-title"
              href={r.url}
              target="_blank"
              rel="noreferrer"
            >
              {r.name}
              <ExternalLink size={17} />
            </a>
            <p>{r.description}</p>
            {category === "Favourites" && (
              <div className="row">
                <button
                  className="icon-button bordered"
                  aria-label={`Move ${r.name} up`}
                  disabled={data.favouriteResources[0] === r.id}
                  onClick={() => move(r.id, -1)}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  className="icon-button bordered"
                  aria-label={`Move ${r.name} down`}
                  disabled={data.favouriteResources.at(-1) === r.id}
                  onClick={() => move(r.id, 1)}
                >
                  <ArrowDown size={16} />
                </button>
              </div>
            )}
            {r.category === "Personal" && (
              <button
                className="text-button"
                onClick={() =>
                  update((d) => ({
                    ...d,
                    customResources: d.customResources.filter(
                      (x) => x.id !== r.id,
                    ),
                    favouriteResources: d.favouriteResources.filter(
                      (x) => x !== r.id,
                    ),
                  }))
                }
              >
                Delete custom link
              </button>
            )}
          </article>
        ))}
      </div>
      {!list.length && (
        <div className="empty-state">
          <FolderOpen size={30} />
          <h2>No matching resources</h2>
          <p>Try another category or favourite a resource.</p>
        </div>
      )}
      <div className="card">
        <div className="row between">
          <div>
            <div className="eyebrow">Available offline</div>
            <h2>Personal reference files</h2>
          </div>
          <FileText size={24} />
        </div>
        <p>
          Import your own PDFs, text files or images. Files stay on this device
          and are never uploaded. Only import material you are permitted to
          store.
        </p>
        <label className="button secondary file-label">
          <Upload size={17} />
          {busy ? "Importing…" : "Import a reference file"}
          <input
            disabled={busy}
            type="file"
            accept="application/pdf,text/plain,image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (
                ![
                  "application/pdf",
                  "text/plain",
                  "image/jpeg",
                  "image/png",
                  "image/webp",
                ].includes(f.type)
              ) {
                notify("Supported files: PDF, plain text, JPEG, PNG and WebP.");
                return;
              }
              setBusy(true);
              try {
                if (
                  f.type === "application/pdf" &&
                  !(await f.slice(0, 5).text()).startsWith("%PDF-")
                )
                  throw new Error("The selected file is not a valid PDF.");
                await storage.file(f, f.name);
                await reload();
                notify("Reference saved on this device");
              } catch (err) {
                notify((err as Error).message);
              } finally {
                setBusy(false);
                e.target.value = "";
              }
            }}
          />
        </label>
        {files
          .filter((f) => f.kind === "reference")
          .map((f) => (
            <LocalFile
              key={f.id}
              file={f}
              remove={() => {
                void storage.deleteFile(f.id).then(reload);
              }}
            />
          ))}
        <p className="caption">
          20 MB maximum per file. HTML, scripts, SVG and executable files are
          not accepted. Safari may open PDFs in its own viewer. Export local
          records before clearing Safari website data.
        </p>
      </div>
      <p className="caption">
        Links checked 22 December 2026. External sites have their own privacy
        policies. Member systems are shortcuts only; no credentials or
        restricted information are imported.
      </p>
      {add && (
        <Sheet title="Add a personal link" onClose={() => setAdd(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              try {
                const url = new URL(String(f.get("url")));
                if (url.protocol !== "https:")
                  throw new Error("Use an HTTPS link.");
                update((d) => ({
                  ...d,
                  customResources: [
                    ...d.customResources,
                    {
                      id: crypto.randomUUID(),
                      name: String(f.get("name")).trim(),
                      url: url.href,
                      category: "Personal",
                      description: String(f.get("description")),
                    },
                  ],
                }));
                setAdd(false);
              } catch (err) {
                notify((err as Error).message);
              }
            }}
          >
            <label>
              Name
              <input name="name" required maxLength={80} />
            </label>
            <label>
              HTTPS URL
              <input
                type="url"
                name="url"
                required
                maxLength={2000}
                placeholder="https://"
              />
            </label>
            <label>
              Description
              <input name="description" maxLength={200} />
            </label>
            <button className="button">Save link</button>
          </form>
        </Sheet>
      )}
    </section>
  );
}
