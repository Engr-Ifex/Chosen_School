import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/site/PageHeader';
import { fetchGallery, type PublicGalleryImage, type PublicGalleryVideo } from '../lib/api';

/**
 * Photo gallery — FR-030, FR-031, DESIGN.md §4.
 *
 * Shows only what the server returns from `/public/gallery`: published photos
 * and published video ids. Every image carries its alt text and intrinsic size,
 * so the grid does not jump as photos load.
 *
 * **Videos load nothing until clicked.** The placeholder is a plain button,
 * with no thumbnail fetched from YouTube, so a visitor's browser contacts
 * YouTube only when they choose to play. The embed uses `youtube-nocookie.com`
 * (DATA_MODEL §8.2).
 */

function Viewer({
  images,
  index,
  onClose,
  onMove,
}: {
  images: PublicGalleryImage[];
  index: number;
  onClose: () => void;
  onMove: (next: number) => void;
}) {
  const image = images[index]!;
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(document.activeElement);

  useEffect(() => {
    closeRef.current?.focus();
    const returnTo = opener.current;
    return () => {
      // Back to the photo that was opened, for keyboard users.
      if (returnTo instanceof HTMLElement) returnTo.focus();
    };
  }, []);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') onClose();
    if (event.key === 'ArrowRight') onMove((index + 1) % images.length);
    if (event.key === 'ArrowLeft') onMove((index - 1 + images.length) % images.length);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photo ${index + 1} of ${images.length}`}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 p-4"
    >
      <div className="flex w-full max-w-4xl justify-end">
        <button ref={closeRef} type="button" onClick={onClose} className="rounded px-3 py-2 text-sm font-medium text-white hover:bg-white/10">
          Close
        </button>
      </div>
      <img
        src={image.url}
        alt={image.altText}
        width={image.width}
        height={image.height}
        className="max-h-[75vh] w-auto max-w-full object-contain"
      />
      {image.caption && <p className="mt-3 max-w-3xl text-center text-sm text-white">{image.caption}</p>}
      {images.length > 1 && (
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={() => onMove((index - 1 + images.length) % images.length)} className="rounded border border-white/40 px-4 py-2 text-sm text-white hover:bg-white/10">
            Previous
          </button>
          <button type="button" onClick={() => onMove((index + 1) % images.length)} className="rounded border border-white/40 px-4 py-2 text-sm text-white hover:bg-white/10">
            Next
          </button>
        </div>
      )}
    </div>
  );
}

function Video({ video }: { video: PublicGalleryVideo }) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-[var(--radius-card)] bg-black">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.youtubeId)}?autoplay=1&rel=0`}
          title={video.title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] bg-brand-dark p-4 text-white hover:bg-brand"
    >
      <span aria-hidden="true" className="text-4xl">
        ▶
      </span>
      <span className="text-base font-medium">Play: {video.title}</span>
      <span className="text-xs text-white/80">Loads the video from YouTube</span>
    </button>
  );
}

export default function Gallery() {
  const [images, setImages] = useState<PublicGalleryImage[]>([]);
  const [videos, setVideos] = useState<PublicGalleryVideo[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [open, setOpen] = useState<number | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    const result = await fetchGallery();
    if (result) {
      setImages(result.images);
      setVideos(result.videos);
      setState('ready');
    } else {
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <PageHeader eyebrow="Gallery" title="Life at Chosen School" intro="Moments from life at Chosen School." />
    <Container>
      <div className="py-8 sm:py-14">

        {state === 'loading' && <p className="mt-8 text-muted">Loading…</p>}
        {state === 'error' && (
          <div role="alert" className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-warning/30 bg-warning-soft p-4">
            <p className="text-sm font-medium text-warning">We could not load the gallery. Check your connection and try again.</p>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        )}

        {state === 'ready' && images.length === 0 && videos.length === 0 && (
          <p className="mt-8 text-muted">There are no photos or videos to show yet.</p>
        )}

        {state === 'ready' && images.length > 0 && (
          <section aria-labelledby="photos-heading" className="mt-8">
            <h2 id="photos-heading" className="text-xl font-extrabold text-brand-dark">
              Photos
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {images.map((image, index) => (
                <li key={image.id}>
                  <button type="button" onClick={() => setOpen(index)} className="block w-full overflow-hidden rounded-[var(--radius-card)] bg-brand-soft">
                    <img
                      src={image.url}
                      alt={image.altText}
                      width={image.width}
                      height={image.height}
                      loading="lazy"
                      className="aspect-[4/3] h-auto w-full object-cover transition-transform hover:scale-105"
                    />
                  </button>
                  {image.caption && <p className="mt-1 text-sm text-muted">{image.caption}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {state === 'ready' && videos.length > 0 && (
          <section aria-labelledby="videos-heading" className="mt-10">
            <h2 id="videos-heading" className="text-xl font-extrabold text-brand-dark">
              Videos
            </h2>
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {videos.map((video) => (
                <li key={video.id}>
                  <Video video={video} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {open !== null && images[open] && <Viewer images={images} index={open} onClose={() => setOpen(null)} onMove={setOpen} />}
      </div>
    </Container>
    </>
  );
}
