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
  if (src.startsWith('/')) {
    return src;
  }
  if (src.startsWith('uploads/')) {
    return `/${src}`;
  }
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

  // Build normalized media items preserving type & metadata when available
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

  // Keyboard navigation for Lightbox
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
      <div className="flex flex-col items-center justify-center text-center py-8 px-4 rounded-xl border border-dashed border-gray-200 bg-gray-50/60">
        <Camera className="w-8 h-8 text-gray-300 mb-2" />
        <p className="text-sm font-medium text-gray-500">No photos attached</p>
        <p className="text-xs text-gray-400 mt-0.5">
          Citizen evidence and resolution proof images will appear here.
        </p>
      </div>
    );
  }

  const handleImageError = (url) => {
    setLoadErrors((prev) => ({ ...prev, [url]: true }));
  };

  return (
    <>
      {/* Filter tabs when both evidence & resolution proof exist */}
      {evidenceCount > 0 && proofCount > 0 && (
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          {[
            { id: 'all', label: `All Media (${mediaItems.length})` },
            { id: 'evidence', label: `Citizen Evidence (${evidenceCount})` },
            { id: 'resolution_proof', label: `Resolution Proof (${proofCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveFilter(tab.id);
                setLightbox(null);
              }}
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

      {/* Organized Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {visibleItems.map((item, i) => {
          const isDeviceUri = isLocalDeviceUri(item.url);
          const isFailed = loadErrors[item.url] || isDeviceUri;
          const isProof = item.fileType === 'resolution_proof';

          return (
            <div
              key={`${item.url}-${i}`}
              className="group rounded-xl overflow-hidden border border-gray-200 hover:border-[#1a6b3c] bg-white shadow-sm hover:shadow-md transition-all flex flex-col"
            >
              {/* Thumbnail */}
              <button
                type="button"
                onClick={() => setLightbox(i)}
                className="relative aspect-[4/3] w-full bg-gray-100 overflow-hidden focus:outline-none"
                aria-label={`View ${isProof ? 'resolution proof' : 'citizen evidence'} ${i + 1}`}
              >
                {isFailed ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gray-50">
                    <Camera className="w-7 h-7 text-gray-400 mb-1.5" />
                    <span className="text-xs font-semibold text-gray-600">
                      {isDeviceUri ? 'Legacy Mobile Local File' : 'Preview Unavailable'}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-1 max-w-[180px] leading-tight">
                      {isDeviceUri
                        ? 'Captured prior to cloud upload sync'
                        : 'Image could not be loaded'}
                    </span>
                  </div>
                ) : (
                  <>
                    <img
                      src={item.url}
                      alt={`${isProof ? 'Resolution proof' : 'Citizen evidence'} ${i + 1}`}
                      onError={() => handleImageError(item.url)}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 text-gray-900 px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow">
                        <ZoomIn className="w-3.5 h-3.5" /> Inspect
                      </span>
                    </div>
                  </>
                )}

                {/* Category Badge */}
                <span
                  className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm ${
                    isProof
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-900/75 text-white backdrop-blur-sm'
                  }`}
                >
                  {isProof ? (
                    <>
                      <ShieldCheck className="w-3 h-3" /> Resolution Proof
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-3 h-3" /> Citizen Evidence
                    </>
                  )}
                </span>
              </button>

              {/* Card Footer */}
              <div className="px-3 py-2 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span className="truncate font-medium text-gray-700">
                  {item.createdAt ? formatDate(item.createdAt) : `Photo #${i + 1}`}
                </span>
                {!isDeviceUri && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1a6b3c] hover:underline font-medium flex items-center gap-1 flex-shrink-0"
                    title="Open original image"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox */}
      {lightbox !== null && visibleItems[lightbox] && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-5xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar */}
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
                    ? 'Resolution Proof'
                    : 'Citizen Evidence'}
                </span>
                {visibleItems[lightbox].createdAt && (
                  <span className="text-xs text-gray-300">
                    {formatDate(visibleItems[lightbox].createdAt)}
                  </span>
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

            {loadErrors[visibleItems[lightbox].url] ||
            isLocalDeviceUri(visibleItems[lightbox].url) ? (
              <div className="w-full max-w-md bg-white rounded-2xl p-6 text-center shadow-xl">
                <Camera className="w-12 h-12 text-[#1a6b3c] mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-900 mb-1">
                  {isLocalDeviceUri(visibleItems[lightbox].url)
                    ? 'Legacy Mobile Local Photo'
                    : 'Image Unavailable'}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {isLocalDeviceUri(visibleItems[lightbox].url)
                    ? 'This report was submitted with a local phone file path before Cloudinary cloud upload was enabled. New reports upload directly to Cloudinary.'
                    : 'This image could not be loaded from the remote server.'}
                </p>
              </div>
            ) : (
              <img
                src={visibleItems[lightbox].url}
                alt={`Evidence ${lightbox + 1}`}
                className="w-full max-h-[75vh] object-contain rounded-xl shadow-2xl bg-black/40"
              />
            )}

            {/* Nav & Action Controls */}
            <div className="flex items-center justify-between w-full max-w-lg mt-4 px-2">
              <button
                onClick={() =>
                  setLightbox((l) => (l > 0 ? l - 1 : visibleItems.length - 1))
                }
                className="px-4 py-2 bg-white/15 text-white rounded-lg text-sm hover:bg-white/25 flex items-center gap-2 backdrop-blur-sm transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Prev
              </button>
              <div className="flex items-center gap-3">
                <span className="text-white text-sm font-medium">
                  {lightbox + 1} / {visibleItems.length}
                </span>
                {!isLocalDeviceUri(visibleItems[lightbox].url) && (
                  <>
                    <a
                      href={visibleItems[lightbox].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 bg-white/15 hover:bg-white/25 text-white rounded-lg transition-colors flex items-center gap-1 text-xs"
                      title="Open full size"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <a
                      href={visibleItems[lightbox].url}
                      download
                      className="p-2 bg-white/15 hover:bg-white/25 text-white rounded-lg transition-colors flex items-center gap-1 text-xs"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </>
                )}
              </div>
              <button
                onClick={() =>
                  setLightbox((l) => (l < visibleItems.length - 1 ? l + 1 : 0))
                }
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
