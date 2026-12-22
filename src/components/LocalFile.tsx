import { useEffect, useState } from "react";
import { FileText, Trash2 } from "lucide-react";
import type { StoredFile } from "../lib/storage";
export function LocalFile({
  file,
  remove,
}: {
  file: StoredFile;
  remove?: () => void;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectURL = URL.createObjectURL(file.blob);
    setUrl(objectURL);
    return () => URL.revokeObjectURL(objectURL);
  }, [file]);
  return (
    <div className="local-file">
      {file.kind === "photo" ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={file.name} loading="lazy" />
        </a>
      ) : (
        <FileText size={24} />
      )}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        download={file.blob.type === "text/plain" ? file.name : undefined}
      >
        {file.name}
        <small>{(file.blob.size / 1024).toFixed(0)} KB · on this device</small>
      </a>
      {remove && (
        <button
          className="icon-button"
          aria-label={`Delete ${file.name}`}
          onClick={remove}
        >
          <Trash2 size={18} />
        </button>
      )}
    </div>
  );
}
