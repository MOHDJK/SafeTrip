import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";

interface Photo {
  id: string;
  url: string;
  caption?: string | null;
}

interface PhotoLightboxProps {
  photos: Photo[];
  initialIndex: number;
  open: boolean;
  onClose: () => void;
  onDelete?: (photo: Photo) => void;
}

const PhotoLightbox = ({ photos, initialIndex, open, onClose, onDelete }: PhotoLightboxProps) => {
  const [index, setIndex] = useState(initialIndex);
  const [direction, setDirection] = useState(0);

  useEffect(() => {
    setIndex(initialIndex);
  }, [initialIndex]);

  const navigate = useCallback((dir: number) => {
    setDirection(dir);
    setIndex((prev) => {
      const next = prev + dir;
      if (next < 0) return photos.length - 1;
      if (next >= photos.length) return 0;
      return next;
    });
  }, [photos.length]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") navigate(-1);
      if (e.key === "ArrowRight") navigate(1);
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, navigate, onClose]);

  if (!open || photos.length === 0) return null;

  const photo = photos[index];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999] bg-background/95 backdrop-blur-xl flex flex-col"
        onClick={onClose}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between p-4 z-10" onClick={(e) => e.stopPropagation()}>
          <span className="text-sm text-muted-foreground font-medium">{index + 1} / {photos.length}</span>
          <div className="flex gap-2">
            {onDelete && (
              <motion.button
                whileTap={{ scale: 0.85 }}
                onClick={() => { onDelete(photo); onClose(); }}
                className="h-10 w-10 rounded-xl bg-destructive/10 flex items-center justify-center"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </motion.button>
            )}
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={onClose}
              className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center"
            >
              <X className="h-4 w-4 text-foreground" />
            </motion.button>
          </div>
        </div>

        {/* Image */}
        <div className="flex-1 flex items-center justify-center relative px-4" onClick={(e) => e.stopPropagation()}>
          {photos.length > 1 && (
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={() => navigate(-1)}
              className="absolute left-2 z-10 h-10 w-10 rounded-full bg-muted/80 flex items-center justify-center"
            >
              <ChevronLeft className="h-5 w-5 text-foreground" />
            </motion.button>
          )}

          <AnimatePresence mode="wait" custom={direction}>
            <motion.img
              key={photo.id}
              src={photo.url}
              alt={photo.caption || ""}
              custom={direction}
              initial={{ opacity: 0, x: direction * 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 100 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="max-h-[70vh] max-w-full object-contain rounded-2xl"
              draggable={false}
              onPointerDown={(e) => {
                const startX = e.clientX;
                const handler = (ev: PointerEvent) => {
                  const diff = ev.clientX - startX;
                  if (Math.abs(diff) > 60) {
                    navigate(diff > 0 ? -1 : 1);
                    window.removeEventListener("pointerup", handler);
                  }
                };
                window.addEventListener("pointerup", handler, { once: true });
              }}
            />
          </AnimatePresence>

          {photos.length > 1 && (
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={() => navigate(1)}
              className="absolute right-2 z-10 h-10 w-10 rounded-full bg-muted/80 flex items-center justify-center"
            >
              <ChevronRight className="h-5 w-5 text-foreground" />
            </motion.button>
          )}
        </div>

        {/* Caption */}
        {photo.caption && (
          <div className="p-4 text-center">
            <p className="text-sm text-muted-foreground">{photo.caption}</p>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default PhotoLightbox;
