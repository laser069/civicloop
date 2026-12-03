"use client";
import { useEffect, useState } from "react";
import { getStorageImageUrl } from "../../services/upload.service";
import { EmptyState } from "../common/EmptyState";

interface ImageGalleryProps {
  paths: string[];
  emptyMessage?: string;
}

export function ImageGallery({
  paths,
  emptyMessage = "No photographs attached.",
}: ImageGalleryProps) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (paths.length === 0) {
      setUrls({});
      return;
    }

    setLoading(true);
    Promise.all(
      paths.map(async (path) => {
        try {
          const url = await getStorageImageUrl(path);
          return [path, url] as const;
        } catch {
          return [path, ""] as const;
        }
      })
    )
      .then((entries) => {
        if (!cancelled) {
          setUrls(Object.fromEntries(entries));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [paths]);

  if (paths.length === 0) {
    return (
      <EmptyState title="No photographs" description={emptyMessage} />
    );
  }

  if (loading && Object.keys(urls).length === 0) {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {paths.map((path) => (
          <div
            key={path}
            className="aspect-4/3 animate-pulse rounded-xl bg-slate-200"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {paths.map((path, index) => {
        const url = urls[path];
        return (
          <div
            key={path}
            className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
          >
            {url ? (
              <a href={url} target="_blank" rel="noreferrer">
                <img
                  src={url}
                  alt={`Attachment ${index + 1}`}
                  className="aspect-4/3 w-full object-cover transition-opacity hover:opacity-95"
                />
              </a>
            ) : (
              <div className="flex aspect-4/3 items-center justify-center p-4 text-center text-xs text-slate-500">
                Unable to load image
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
