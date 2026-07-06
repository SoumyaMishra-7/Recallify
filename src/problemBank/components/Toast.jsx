import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, TriangleAlert, X } from "lucide-react";

export default function Toast({ toast, onDismiss }) {
  const Icon = toast?.type === "error" ? TriangleAlert : CheckCircle2;

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="fixed right-4 top-4 z-[70] flex max-w-sm items-start gap-3 rounded-xl border border-white/10 bg-slate-950/90 p-4 text-sm text-white shadow-2xl backdrop-blur-xl"
          exit={{ opacity: 0, y: -16 }}
          initial={{ opacity: 0, y: -16 }}
          role="status"
        >
          <Icon className={`mt-0.5 h-5 w-5 ${toast.type === "error" ? "text-rose-300" : "text-emerald-300"}`} />
          <p className="min-w-0 flex-1 leading-5 text-slate-200">{toast.message}</p>
          <button aria-label="Dismiss notification" className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white" onClick={onDismiss} type="button">
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
