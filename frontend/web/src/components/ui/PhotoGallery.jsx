import { useState, useEffect, useMemo } from 'react';
import {
  Camera,
  ArrowLeft,
  ArrowRight,
  X,
  ExternalLink,
  Download,
  ShieldCheck,
  Image as ImageIcon,
  ZoomIn,
  Maximize2,
} from 'lucide-react';

function resolvePhotoUrl(src) {
  if (!src) return '';
  if (typeof src === 'object') {
    src = src.file_url || src.url || src.path || '';
  }
  if (typeof src !== 'string') return '';
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
    return src;
  }
  if (src.startsWith('/')) return src;
  if (src.startsWith('uploads/')) return `/${src}`;
  return src;
}

function isLocalDeviceUri(url) {
  return typeof url === 'string' && (url.startsWith('file://') || url.startsWith('content://'));
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function PhotoGallery({ photos = [], attachments = [] }) {
  const [lightbox, setLightbox] = useState(null);
  const [loadErrors, setLoadErrors] = useState({});
  const [activeFilter, setActiveFilter] = useState('all');

  // Build normalized media items
  const mediaItems = useMemo(() => {
    const items = [];
    const seenUrls = new Set();

    if (Array.isArray(attachments) && attachments.length > 0) {
      for (const att of attachments) {
        const url = resolvePhotoUrl(att);
        if (!url || seenUrls.has(url)) continue;
        seenUrls.add(url);
        items.push({
          url,
          fileType: att.file_type === 'resolution_proof' ? 'resolution_proof' : 'evidence',
          fileName: att.file_name || 'Attachment',
          createdAt: att.created_at || null,
        });
      }
    }

    if (Array.isArray(photos)) {
      for (const p of photos) {
        const url = resolvePhotoUrl(p);
        if (!url || seenUrls.has(url)) continue;
        seenUrls.add(url);
        items.push({
          url,
          fileType: 'evidence',
          fileName: 'Report Photo',
          createdAt: null,
        });
      }
    }

    return items;
  }, [photos, attachments]);

  const evidenceCount = mediaItems.filter((m) => m.fileType === 'evidence').length;
  const proofCount = mediaItems.filter((m) => m.fileType === 'resolution_proof').length;

  const visibleItems = useMemo(() => {
    if (activeFilter === 'all') return mediaItems;
    return mediaItems.filter((m) => m.fileType === activeFilter);
  }, [mediaItems, activeFilter]);

  // Keyboard navigation
  useEffect(() => {
    if (lightbox === null) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowLeft') setLightbox((l) => (l > 0 ? l - 1 : visibleItems.length - 1));
      if (e.key === 'ArrowRight') setLightbox((l) => (l < visibleItems.length - 1 ? l + 1 : 0));
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox, visibleItems.length]);

  if (!mediaItems.length) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-10 px-4 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/60">
        <Camera className="w-10 h-10 text-gray-300 mb-3" />
        <p className="text-sm font-semibold text-gray-500">No photos attached</p>
        <p className="text-xs text-gray-400 mt-1">
          Citizen evidence and resolution proof images will appear here.
        </p>
      </div>
    );
  }

  const handleImageError = (url) => {
    setLoadErrors((prev) => ({ ...prev, [url]: true }));
  };

  // ── Hero layout: 1 image → full-width; 2 → side-by-side; 3+ → featured + thumbnails ──
  const HeroLayout = () => {
    if (visibleItems.length === 0) return null;
    const [featured, ...rest] = visibleItems;
    const featuredFailed =
      loadErrors[featured.url] || isLocalDeviceUri(featured.url);
    const isFeaturedProof = featured.fileType === 'resolution_proof';

    return (
      <div className="space-y-3">
        {/* Featured / Primary Image */}
        <button
          type="button"
          onClick={() => setLightbox(0)}
          className="group relative w-full rounded-2xl overflow-hidden border border-gray-200 hover:border-[#1a6b3c] shadow-sm hover:shadow-lg transition-all focus:outline-none"
          style={{ minHeight: '340px' }}
          aria-label={`View full image: ${featured.fileName}`}
        >
          {featuredFailed ? (
            <div className="w-full flex flex-col items-center justify-center bg-gray-100 py-16 px-4 text-center rounded-2xl" style={{ minHeight: '340px' }}>
              <Camera className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-sm font-semibold text-gray-500">Preview Unavailable</p>
              <p className="text-xs text-gray-400 mt-1">Legacy device file — cloud upload required for display.</p>
            </div>
          ) : (
            <img
              src={featured.url}
              alt={featured.fileName}
              onError={() => handleImageError(featured.url)}
              className="w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              style={{ minHeight: '340px', maxHeight: '480px' }}
            />
          )}

          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4">
            <div className="flex justify-end">
              <span className="bg-white/90 text-gray-900 px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow">
                <Maximize2 className="w-3.5 h-3.5" /> Expand
              </span>
            </div>
            <div className="flex items-center justify-between">
              {featured.createdAt && (
                <span className="text-xs text-white/80">{formatDate(featured.createdAt)}</span>
              )}
              {!isLocalDeviceUri(featured.url) && (
                <a
                  href={featured.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-white/80 hover:text-white ml-auto flex items-center gap-1 text-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open full size
                </a>
              )}
            </div>
          </div>

          {/* Type Badge */}
          <span
            className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold shadow ${
              isFeaturedProof ? 'bg-emerald-600 text-white' : 'bg-black/60 text-white backdrop-blur-sm'
            }`}
          >
            {isFeaturedProof ? (
              <><ShieldCheck className="w-3.5 h-3.5" /> Resolution Proof</>
            ) : (
              <><ImageIcon className="w-3.5 h-3.5" /> Citizen Evidence</>
            )}
          </span>

          {/* Count badge if multiple */}
          {visibleItems.length > 1 && (
            <span className="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-bold px-2.5 py-1 rounded-full backdrop-blur-sm">
              1 / {visibleItems.length}
            </span>
          )}
        </button>

        {/* Thumbnails Row */}
        {rest.length > 0 && (
          <div className={`grid gap-3 ${rest.length === 1 ? 'grid-cols-1' : rest.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {rest.map((item, idx) => {
              const i = idx + 1; // index in visibleItems
              const failed = loadErrors[item.url] || isLocalDeviceUri(item.url);
              const isProof = item.fileType === 'resolution_proof';
              return (
                <button
                  key={`${item.url}-${i}`}
                  type="button"
                  onClick={() => setLightbox(i)}
                  className="group relative rounded-xl overflow-hidden border border-gray-200 hover:border-[#1a6b3c] shadow-sm hover:shadow-md transition-all focus:outline-none aspect-[4/3] bg-gray-100"
                  aria-label={`View image ${i + 1}`}
                >
                  {failed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gray-50">
                      <Camera className="w-7 h-7 text-gray-300 mb-1" />
                      <span className="text-[10px] text-gray-400 leading-tight">Preview N/A</span>
                    </div>
                  ) : (
                    <img
                      src={item.url}
                      alt={item.fileName}
                      onError={() => handleImageError(item.url)}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                    <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                  </div>
                  {/* Type badge */}
                  <span
                    className={`absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold shadow ${
                      isProof ? 'bg-emerald-600 text-white' : 'bg-black/55 text-white backdrop-blur-sm'
                    }`}
                  >
                    {isProof ? <ShieldCheck className="w-2.5 h-2.5" /> : <ImageIcon className="w-2.5 h-2.5" />}
                    {isProof ? 'Proof' : 'Evidence'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Filter Tabs (only when both types present) */}
      {evidenceCount > 0 && proofCount > 0 && (
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          {[
            { id: 'all', label: `All (${mediaItems.length})` },
            { id: 'evidence', label: `Citizen Evidence (${evidenceCount})` },
            { id: 'resolution_proof', label: `Resolution Proof (${proofCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveFilter(tab.id); setLightbox(null); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeFilter === tab.id
                  ? 'bg-[#1a6b3c] text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Hero Layout Grid */}
      <HeroLayout />

      {/* ── Lightbox ── */}
      {lightbox !== null && visibleItems[lightbox] && (
        <div
          className="fixed inset-0 z-[60] bg-black/92 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-5xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top bar */}
            <div className="w-full flex items-center justify-between text-white mb-3 px-1">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    visibleItems[lightbox].fileType === 'resolution_proof'
                      ? 'bg-emerald-600'
                      : 'bg-white/20'
                  }`}
                >
                  {visibleItems[lightbox].fileType === 'resolution_proof'
                    ? '✓ Resolution Proof'
                    : 'Citizen Evidence'}
                </span>
                {visibleItems[lightbox].createdAt && (
                  <span className="text-xs text-gray-300">{formatDate(visibleItems[lightbox].createdAt)}</span>
                )}
              </div>
              <button
                className="text-white/80 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/10"
                onClick={() => setLightbox(null)}
                aria-label="Close"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Image or fallback */}
            {loadErrors[visibleItems[lightbox].url] || isLocalDeviceUri(visibleItems[lightbox].url) ? (
              <div className="w-full max-w-md bg-white rounded-2xl p-8 text-center shadow-xl">
                <Camera className="w-14 h-14 text-[#1a6b3c] mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-900 mb-1">
                  {isLocalDeviceUri(visibleItems[lightbox].url) ? 'Legacy Local Photo' : 'Image Unavailable'}
                </h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  {isLocalDeviceUri(visibleItems[lightbox].url)
                    ? 'This report was submitted with a local phone file path before Cloudinary cloud upload was enabled. New reports upload directly to Cloudinary.'
                    : 'This image could not be loaded from the remote server.'}
                </p>
              </div>
            ) : (
              <img
                src={visibleItems[lightbox].url}
                alt={`Evidence ${lightbox + 1}`}
                className="w-full max-h-[76vh] object-contain rounded-xl shadow-2xl"
              />
            )}

            {/* Nav & Actions */}
            <div className="flex items-center justify-between w-full max-w-lg mt-4 px-2">
              <button
                onClick={() => setLightbox((l) => (l > 0 ? l - 1 : visibleItems.length - 1))}
                className="px-4 py-2 bg-white/15 text-white rounded-lg text-sm hover:bg-white/25 flex items-center gap-2 backdrop-blur-sm transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Prev
              </button>

              <div className="flex items-center gap-3">
                <span className="text-white text-sm font-semibold">
                  {lightbox + 1} / {visibleItems.length}
                </span>
                {!isLocalDeviceUri(visibleItems[lightbox].url) && (
                  <>
                    <a
                      href={visibleItems[lightbox].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 bg-white/15 hover:bg-white/25 text-white rounded-lg transition-colors"
                      title="Open full size"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <a
                      href={visibleItems[lightbox].url}
                      download
                      className="p-2 bg-white/15 hover:bg-white/25 text-white rounded-lg transition-colors"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </>
                )}
              </div>

              <button
                onClick={() => setLightbox((l) => (l < visibleItems.length - 1 ? l + 1 : 0))}
                className="px-4 py-2 bg-white/15 text-white rounded-lg text-sm hover:bg-white/25 flex items-center gap-2 backdrop-blur-sm transition-colors"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
