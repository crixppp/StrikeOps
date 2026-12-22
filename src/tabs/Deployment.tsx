import { useEffect, useState } from "react";
import {
  Camera,
  Check,
  CheckCheck,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Download,
  Edit3,
  Flag,
  NotebookPen,
  Pause,
  Play,
  Plus,
  Printer,
  Square,
  Tent,
  Trash2,
} from "lucide-react";
import type {
  Deployment as DeploymentData,
  JournalEntry,
} from "../../shared/types";
import { useApp } from "../lib/context";
import { date, duration } from "../lib/format";
import { melbourneInput, melbourneTime } from "../lib/time";
import { storage, download, csvCell, type StoredFile } from "../lib/storage";
import { Sheet } from "../components/Sheet";
import { LocalFile } from "../components/LocalFile";
export default function Deployment() {
  const { data, update, now, notify, settings } = useApp();
  const [selectedId, setSelectedId] = useState(
      data.deployments.find((d) => d.state !== "finished")?.id ||
        data.deployments[0]?.id,
    ),
    [editor, setEditor] = useState<"new" | "edit">(),
    [tab, setTab] = useState("overview"),
    [text, setText] = useState(""),
    [photo, setPhoto] = useState<File>(),
    [files, setFiles] = useState<StoredFile[]>([]),
    [confirmFinish, setConfirmFinish] = useState(false),
    [templateName, setTemplateName] = useState(""),
    [printing, setPrinting] = useState(false);
  const record = data.deployments.find((d) => d.id === selectedId);
  useEffect(() => {
    storage
      .files()
      .then(setFiles)
      .catch(() => {});
  }, [data.deployments]);
  const change = (f: (d: DeploymentData) => DeploymentData) =>
    update((d) => ({
      ...d,
      deployments: d.deployments.map((r) => (r.id === selectedId ? f(r) : r)),
    }));
  const entry = (
    text: string,
    type: JournalEntry["type"] = "event",
  ): JournalEntry => ({
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    text,
    type,
  });
  const saveRecord = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const values = {
        name: String(f.get("name")).trim(),
        incident: String(f.get("incident")),
        team: String(f.get("team")),
        brigade: String(f.get("brigade")),
        expectedReturn: f.get("expected")
          ? melbourneTime(String(f.get("expected")))
          : "",
        staging: String(f.get("staging")),
        accommodation: String(f.get("accommodation")),
        notes: String(f.get("notes")),
      };
      if (editor === "edit") change((d) => ({ ...d, ...values }));
      else {
        const r: DeploymentData = {
          ...values,
          id: crypto.randomUUID(),
          startedAt: new Date().toISOString(),
          state: "active",
          journal: [entry("Deployment started")],
        };
        update((d) => ({ ...d, deployments: [r, ...d.deployments] }));
        setSelectedId(r.id);
      }
      setEditor(undefined);
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const exportRecord = (type: "json" | "csv") => {
    if (!record) return;
    if (type === "json")
      download(
        JSON.stringify(record, null, 2),
        "strikeops-deployment.json",
        "application/json",
      );
    else
      download(
        [
          "Timestamp (UTC),Type,Text",
          ...record.journal.map((j) =>
            [j.at, j.type, j.text].map(csvCell).join(","),
          ),
        ].join("\r\n"),
        "strikeops-journal.csv",
        "text/csv",
      );
  };
  const packed = data.checklist.filter((i) => i.checked).length;
  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            Personal records · Stored on this device
          </div>
          <h1>Deployment</h1>
          <p>A little more organised. Wherever you are.</p>
        </div>
        <button className="button small" onClick={() => setEditor("new")}>
          <Plus size={17} />
          New<span className="desktop-only"> deployment</span>
        </button>
      </div>
      {data.deployments.length > 0 && (
        <label>
          Deployment record
          <select
            value={selectedId || ""}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {data.deployments.map((d) => (
              <option value={d.id} key={d.id}>
                {d.name} · {d.state}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="segmented deployment-segments">
        {[
          ["overview", "Overview"],
          ["packing", "Packing"],
          ["journal", "Journal"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? "selected" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "overview" &&
        (!record ? (
          <div className="empty-state deployment-empty">
            <Tent size={40} />
            <div className="eyebrow">Ready when you are</div>
            <h2>
              Your next deployment
              <br />
              starts here.
            </h2>
            <p>
              Keep your dates, packing list and personal journal together. Your
              records stay on this device.
            </p>
            <button className="button" onClick={() => setEditor("new")}>
              <Plus size={17} />
              Start a deployment
            </button>
            <button className="text-button" onClick={() => setTab("packing")}>
              Prepare your packing list <ChevronRight size={16} />
            </button>
          </div>
        ) : (
          <>
            <div className="deployment-hero">
              <div className="row between">
                <span className="soft-tag">{record.state}</span>
                <button
                  className="icon-button"
                  aria-label="Edit deployment"
                  onClick={() => setEditor("edit")}
                >
                  <Edit3 size={18} />
                </button>
              </div>
              <h2>{record.name}</h2>
              <p>
                {[record.team, record.brigade].filter(Boolean).join(" · ") ||
                  "Personal deployment record"}
              </p>
              <div className="deployment-clock">
                {duration(
                  (record.finishedAt ? Date.parse(record.finishedAt) : now) -
                    Date.parse(record.startedAt),
                )}
              </div>
              <span>elapsed since {date(record.startedAt)}</span>
              <div className="button-group">
                {record.state !== "finished" && (
                  <>
                    <button
                      className="button secondary"
                      onClick={() =>
                        change((d) => ({
                          ...d,
                          state: d.state === "active" ? "paused" : "active",
                          journal: [
                            ...d.journal,
                            entry(
                              d.state === "active"
                                ? "Personal rest started / deployment paused"
                                : "Personal rest ended / deployment resumed",
                              "rest",
                            ),
                          ],
                        }))
                      }
                    >
                      {record.state === "active" ? (
                        <Pause size={17} />
                      ) : (
                        <Play size={17} />
                      )}
                      {record.state === "active" ? "Pause / rest" : "Resume"}
                    </button>
                    <button
                      className="button secondary"
                      onClick={() => setConfirmFinish(true)}
                    >
                      <Flag size={17} />
                      Finish
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="stat-grid three">
              <div className="stat-card">
                <Clock3 size={18} />
                <small>Current shift</small>
                <strong>
                  {record.shiftStartedAt
                    ? duration(now - Date.parse(record.shiftStartedAt))
                    : "Not running"}
                </strong>
                {record.state !== "finished" && (
                  <button
                    className="text-button"
                    onClick={() =>
                      change((d) => ({
                        ...d,
                        shiftStartedAt: d.shiftStartedAt
                          ? undefined
                          : new Date().toISOString(),
                        journal: [
                          ...d.journal,
                          entry(
                            d.shiftStartedAt
                              ? `Shift ended · ${duration(now - Date.parse(d.shiftStartedAt))}`
                              : "Shift started",
                            "shift",
                          ),
                        ],
                      }))
                    }
                  >
                    {record.shiftStartedAt ? "End shift" : "Start shift"}
                  </button>
                )}
              </div>
              <div className="stat-card">
                <Tent size={18} />
                <small>Expected return</small>
                <strong>
                  {record.expectedReturn
                    ? Date.parse(record.expectedReturn) < now
                      ? "Time reached"
                      : duration(Date.parse(record.expectedReturn) - now)
                    : "Not set"}
                </strong>
                <small>
                  {record.expectedReturn && date(record.expectedReturn)}
                </small>
              </div>
              <div className="stat-card">
                <ClipboardCheck size={18} />
                <small>Packing list</small>
                <strong>
                  {packed} / {data.checklist.length}
                </strong>
                <button
                  className="text-button"
                  onClick={() => setTab("packing")}
                >
                  Open checklist
                </button>
              </div>
            </div>
            <div className="card">
              <h2>Deployment details</h2>
              <dl className="detail-grid">
                <dt>Incident</dt>
                <dd>{record.incident || "Not entered"}</dd>
                <dt>Strike team</dt>
                <dd>{record.team || "Not entered"}</dd>
                <dt>Brigade</dt>
                <dd>{record.brigade || "Not entered"}</dd>
                <dt>Staging</dt>
                <dd>{record.staging || "Not entered"}</dd>
                <dt>Accommodation</dt>
                <dd>{record.accommodation || "Not entered"}</dd>
                <dt>Notes</dt>
                <dd className="preserve-whitespace">
                  {record.notes || "None"}
                </dd>
              </dl>
            </div>
            <div className="card">
              <h2>Personal reminders</h2>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={data.settings.reminderEnabled}
                  onChange={(e) =>
                    settings({ reminderEnabled: e.target.checked })
                  }
                />
                Enable reminders while StrikeOps is open
              </label>
              <label>
                Reminder text
                <input
                  value={data.settings.reminderText}
                  maxLength={160}
                  onChange={(e) => settings({ reminderText: e.target.value })}
                />
              </label>
              <label>
                Repeat every
                <select
                  value={data.settings.reminderMinutes}
                  onChange={(e) =>
                    settings({ reminderMinutes: +e.target.value })
                  }
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={120}>2 hours</option>
                </select>
              </label>
              <p className="caption">
                For water, food, medication, device charging or personal breaks.
                iOS may suspend the app; background delivery is not guaranteed.
                Follow official instructions.
              </p>
            </div>
            <div className="card">
              <h2>Export this record</h2>
              <div className="button-group">
                <button
                  className="button secondary"
                  onClick={() => exportRecord("json")}
                >
                  <Download size={16} />
                  JSON
                </button>
                <button
                  className="button secondary"
                  onClick={() => exportRecord("csv")}
                >
                  <Download size={16} />
                  Journal CSV
                </button>
                <button
                  className="button secondary"
                  onClick={() => setPrinting(true)}
                >
                  <Printer size={16} />
                  Printable report
                </button>
              </div>
              <p className="caption">
                JSON and CSV contain text and photo references. Settings →
                Export all personal data includes the actual local photographs
                and documents.
              </p>
            </div>
          </>
        ))}
      {tab === "packing" && (
        <>
          <div className="card">
            <div className="row between">
              <h2>Packing checklist</h2>
              <strong>
                {packed}/{data.checklist.length}
              </strong>
            </div>
            <progress value={packed} max={Math.max(1, data.checklist.length)} />
            <p className="caption">
              A personal packing aid. Follow your brigade’s authorised
              requirements.
            </p>
            <button
              className="text-button"
              onClick={() =>
                update((d) => ({
                  ...d,
                  checklist: d.checklist.map((i) => ({ ...i, checked: false })),
                }))
              }
            >
              Reset all ticks
            </button>
          </div>
          {[...new Set(data.checklist.map((i) => i.category))].map((c) => (
            <div className="card packing-category" key={c}>
              <h3>{c}</h3>
              {data.checklist
                .filter((i) => i.category === c)
                .map((i) => (
                  <div className="packing-item" key={i.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={i.checked}
                        onChange={(e) =>
                          update((d) => ({
                            ...d,
                            checklist: d.checklist.map((x) =>
                              x.id === i.id
                                ? { ...x, checked: e.target.checked }
                                : x,
                            ),
                          }))
                        }
                      />
                      <span className={i.checked ? "checked-text" : ""}>
                        {i.text}
                      </span>
                    </label>
                    <button
                      className="icon-button"
                      aria-label={`Delete packing item ${i.text}`}
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          checklist: d.checklist.filter((x) => x.id !== i.id),
                        }))
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
            </div>
          ))}
          <div className="card">
            <h2>Add an item</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                update((d) => ({
                  ...d,
                  checklist: [
                    ...d.checklist,
                    {
                      id: crypto.randomUUID(),
                      text: String(f.get("text")).trim(),
                      category: String(f.get("category")).trim(),
                      checked: false,
                    },
                  ],
                }));
                e.currentTarget.reset();
              }}
            >
              <label>
                Item
                <input name="text" required maxLength={120} />
              </label>
              <label>
                Category
                <input
                  name="category"
                  list="packing-categories"
                  required
                  defaultValue="Miscellaneous equipment"
                  maxLength={60}
                />
                <datalist id="packing-categories">
                  {[...new Set(data.checklist.map((i) => i.category))].map(
                    (c) => (
                      <option key={c}>{c}</option>
                    ),
                  )}
                </datalist>
              </label>
              <button className="button">
                <Plus size={17} />
                Add item
              </button>
            </form>
          </div>
          <div className="card">
            <h2>Reusable templates</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                update((d) => ({
                  ...d,
                  templates: [
                    ...d.templates.filter((t) => t.name !== templateName),
                    {
                      name: templateName,
                      items: d.checklist.map((i) => ({ ...i, checked: false })),
                    },
                  ],
                }));
                setTemplateName("");
                notify("Packing template saved");
              }}
            >
              <label>
                Template name
                <input
                  value={templateName}
                  required
                  maxLength={80}
                  onChange={(e) => setTemplateName(e.target.value)}
                />
              </label>
              <button className="button secondary">
                Save current list as template
              </button>
            </form>
            {data.templates.map((t) => (
              <div className="row between wrap" key={t.name}>
                <span>{t.name}</span>
                <div className="row">
                  <button
                    className="text-button"
                    onClick={() =>
                      update((d) => ({
                        ...d,
                        checklist: t.items.map((i) => ({
                          ...i,
                          checked: false,
                        })),
                      }))
                    }
                  >
                    Use template
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Delete template ${t.name}`}
                    onClick={() =>
                      update((d) => ({
                        ...d,
                        templates: d.templates.filter((x) => x.name !== t.name),
                      }))
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {tab === "journal" &&
        (!record ? (
          <div className="empty-state">
            <NotebookPen size={30} />
            <h2>Start a deployment to keep a journal</h2>
            <button className="button" onClick={() => setEditor("new")}>
              New deployment
            </button>
          </div>
        ) : (
          <>
            <p className="notice">
              Personal observations only. Do not record restricted operational
              information, identifiable patient details or sensitive crew
              information.
            </p>
            <div className="card">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!text.trim() && !photo) return;
                  try {
                    const photoId = photo
                      ? await storage.file(photo, photo.name, "photo")
                      : undefined;
                    change((d) => ({
                      ...d,
                      journal: [
                        ...d.journal,
                        { ...entry(text.trim(), "note"), photoId },
                      ],
                    }));
                    setText("");
                    setPhoto(undefined);
                  } catch (e) {
                    notify((e as Error).message);
                  }
                }}
              >
                <label>
                  Personal journal entry
                  <textarea
                    rows={4}
                    value={text}
                    maxLength={6000}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Add a timestamped personal note…"
                  />
                </label>
                <label className="file-label">
                  <Camera size={17} />
                  {photo ? photo.name : "Attach a personal photograph"}
                  <input
                    key={photo?.name || "empty"}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (
                        f &&
                        !["image/jpeg", "image/png", "image/webp"].includes(
                          f.type,
                        )
                      )
                        notify("Use a JPEG, PNG or WebP photograph.");
                      else setPhoto(f);
                    }}
                  />
                </label>
                <button className="button">
                  <Plus size={17} />
                  Add entry
                </button>
              </form>
            </div>
            <div className="timeline">
              {[...record.journal].reverse().map((j) => (
                <article key={j.id} className="timeline-entry">
                  <span className="timeline-dot" />
                  <div className="row between">
                    <small>
                      {date(j.at)} · {j.type}
                    </small>
                    {j.type === "note" && (
                      <button
                        className="icon-button"
                        aria-label="Delete journal note"
                        onClick={() => {
                          change((d) => ({
                            ...d,
                            journal: d.journal.filter((x) => x.id !== j.id),
                          }));
                          if (j.photoId) void storage.deleteFile(j.photoId);
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <p className="preserve-whitespace">{j.text}</p>
                  {j.photoId && files.find((f) => f.id === j.photoId) && (
                    <LocalFile file={files.find((f) => f.id === j.photoId)!} />
                  )}
                </article>
              ))}
            </div>
          </>
        ))}
      <p className="caption">
        Personal timers and rest records are not an official fatigue-management
        or compliance system. Elapsed time includes pauses; rest periods appear
        in the journal timeline.
      </p>
      {editor && (
        <Sheet
          title={
            editor === "new" ? "New personal deployment" : "Edit deployment"
          }
          onClose={() => setEditor(undefined)}
        >
          <form onSubmit={saveRecord} key={editor}>
            <label>
              Deployment name
              <input
                name="name"
                required
                maxLength={100}
                defaultValue={editor === "edit" ? record?.name : ""}
                placeholder="My deployment"
              />
            </label>
            {[
              ["incident", "Incident name"],
              ["team", "Strike team identifier"],
              ["brigade", "Brigade"],
              ["staging", "Staging location"],
              ["accommodation", "Accommodation location"],
            ].map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  name={key}
                  maxLength={150}
                  defaultValue={
                    editor === "edit"
                      ? String(record?.[key as keyof DeploymentData] || "")
                      : ""
                  }
                  list={
                    key === "staging" || key === "accommodation"
                      ? "saved-locations"
                      : undefined
                  }
                />
              </label>
            ))}
            <datalist id="saved-locations">
              {data.locations.map((l) => (
                <option key={l.id}>{l.name}</option>
              ))}
            </datalist>
            <label>
              Expected return · Melbourne time
              <input
                name="expected"
                type="datetime-local"
                defaultValue={
                  editor === "edit" && record?.expectedReturn
                    ? melbourneInput(record.expectedReturn)
                    : ""
                }
              />
            </label>
            <p className="caption">
              During the autumn repeated hour, the earlier occurrence is used.
            </p>
            <label>
              Personal notes
              <textarea
                name="notes"
                maxLength={6000}
                defaultValue={editor === "edit" ? record?.notes : ""}
              />
            </label>
            <button className="button">
              <Check size={17} />
              {editor === "new" ? "Start deployment" : "Save changes"}
            </button>
          </form>
        </Sheet>
      )}
      {confirmFinish && (
        <Sheet
          title="Finish personal deployment?"
          onClose={() => setConfirmFinish(false)}
        >
          <p>Your record and journal will remain saved on this device.</p>
          <button
            className="button"
            onClick={() => {
              change((d) => ({
                ...d,
                state: "finished",
                finishedAt: new Date().toISOString(),
                shiftStartedAt: undefined,
                journal: [
                  ...d.journal,
                  ...(d.shiftStartedAt
                    ? [
                        entry(
                          `Shift ended · ${duration(now - Date.parse(d.shiftStartedAt))}`,
                          "shift",
                        ),
                      ]
                    : []),
                  entry("Deployment finished"),
                ],
              }));
              setConfirmFinish(false);
            }}
          >
            Finish deployment
          </button>
        </Sheet>
      )}
      {printing && record && (
        <Sheet
          title="Personal deployment report"
          onClose={() => setPrinting(false)}
          wide
        >
          <div className="print-report">
            <h1>StrikeOps · {record.name}</h1>
            <p>Personal, unofficial deployment record</p>
            <p>
              {date(record.startedAt)} —{" "}
              {record.finishedAt ? date(record.finishedAt) : "Ongoing"}
            </p>
            <dl className="detail-grid">
              <dt>Incident</dt>
              <dd>{record.incident}</dd>
              <dt>Strike team / brigade</dt>
              <dd>
                {record.team} / {record.brigade}
              </dd>
              <dt>Staging</dt>
              <dd>{record.staging}</dd>
              <dt>Accommodation</dt>
              <dd>{record.accommodation}</dd>
              <dt>Notes</dt>
              <dd>{record.notes}</dd>
            </dl>
            {record.journal.map((j) => (
              <div key={j.id}>
                <strong>
                  {date(j.at)} · {j.type}
                </strong>
                <p className="preserve-whitespace">{j.text}</p>
              </div>
            ))}
          </div>
          <button className="button no-print" onClick={() => window.print()}>
            <Printer size={17} />
            Print / save PDF
          </button>
        </Sheet>
      )}
    </section>
  );
}
