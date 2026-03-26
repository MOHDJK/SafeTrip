import { useRef, useState } from "react";
import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { Edit2, Trash2 } from "lucide-react";

interface SwipeableCardProps {
  children: React.ReactNode;
  onEdit: () => void;
  onDelete: () => void;
  onClick: () => void;
}

const SWIPE_THRESHOLD = 80;

const SwipeableCard = ({ children, onEdit, onDelete, onClick }: SwipeableCardProps) => {
  const x = useMotionValue(0);
  const [swiped, setSwiped] = useState<"left" | "right" | null>(null);

  const leftOpacity = useTransform(x, [0, SWIPE_THRESHOLD], [0, 1]);
  const rightOpacity = useTransform(x, [-SWIPE_THRESHOLD, 0], [1, 0]);
  const leftScale = useTransform(x, [0, SWIPE_THRESHOLD], [0.5, 1]);
  const rightScale = useTransform(x, [-SWIPE_THRESHOLD, 0], [1, 0.5]);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.x > SWIPE_THRESHOLD) {
      onEdit();
      setSwiped(null);
    } else if (info.offset.x < -SWIPE_THRESHOLD) {
      onDelete();
      setSwiped(null);
    }
    setSwiped(null);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Edit background (swipe right) */}
      <motion.div
        style={{ opacity: leftOpacity, scale: leftScale }}
        className="absolute inset-0 bg-primary/15 flex items-center pl-6 rounded-2xl z-0"
      >
        <div className="flex items-center gap-2 text-primary">
          <Edit2 className="h-5 w-5" />
          <span className="text-sm font-semibold">Edit</span>
        </div>
      </motion.div>

      {/* Delete background (swipe left) */}
      <motion.div
        style={{ opacity: rightOpacity, scale: rightScale }}
        className="absolute inset-0 bg-destructive/15 flex items-center justify-end pr-6 rounded-2xl z-0"
      >
        <div className="flex items-center gap-2 text-destructive">
          <span className="text-sm font-semibold">Delete</span>
          <Trash2 className="h-5 w-5" />
        </div>
      </motion.div>

      {/* Card content */}
      <motion.div
        style={{ x }}
        drag="x"
        dragConstraints={{ left: -120, right: 120 }}
        dragElastic={0.3}
        onDragEnd={handleDragEnd}
        onClick={() => { if (Math.abs(x.get()) < 5) onClick(); }}
        className="relative z-10 cursor-pointer"
      >
        {children}
      </motion.div>
    </div>
  );
};

export default SwipeableCard;
