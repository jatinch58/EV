import { useEffect } from 'react';

const DEFAULT_TITLE = 'Radhe EV – Wholesale EV Scooty Spare Parts, Karol Bagh Delhi';

// Per-page <title> + meta description (+ optional JSON-LD) so pages are shareable and indexable.
export function useMeta(title, description, jsonLd) {
  useEffect(() => {
    document.title = title ? `${title} · Radhe EV` : DEFAULT_TITLE;
    const meta = document.querySelector('meta[name="description"]');
    const prev = meta?.getAttribute('content');
    if (meta && description) meta.setAttribute('content', description);
    let tag;
    if (jsonLd) {
      tag = document.createElement('script');
      tag.type = 'application/ld+json';
      tag.text = JSON.stringify(jsonLd);
      document.head.appendChild(tag);
    }
    return () => { if (meta && prev) meta.setAttribute('content', prev); tag?.remove(); };
  }, [title, description, jsonLd && JSON.stringify(jsonLd)]);
}
