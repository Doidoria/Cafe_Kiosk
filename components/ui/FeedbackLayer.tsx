"use client";

import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { useFeedbackStore, type ToastVariant } from "../../store/useFeedbackStore";

const TOAST_STYLE: Record<ToastVariant, { className: string; Icon: typeof Info }> = {
  success: { className: "bg-brand text-cream", Icon: CircleCheck },
  error: { className: "bg-red-600 text-white", Icon: CircleAlert },
  info: { className: "bg-gray-800 text-white", Icon: Info },
};

export default function FeedbackLayer() {
  const toasts = useFeedbackStore((s) => s.toasts);
  const confirmState = useFeedbackStore((s) => s.confirmState);
  const closeConfirm = useFeedbackStore((s) => s.closeConfirm);

  return (
    <>
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center gap-2 pointer-events-none">
        {toasts.map(({ id, message, variant }) => {
          const { className, Icon } = TOAST_STYLE[variant];
          return (
            <div key={id} role="status" className={`flex items-center gap-2 px-5 py-3 rounded-xl shadow-lg font-bold ${className}`}>
              <Icon size={20} />
              <span>{message}</span>
            </div>
          );
        })}
      </div>

      {confirmState && (
        <div className="fixed inset-0 z-[150] bg-black/50 flex items-center justify-center p-4" onClick={() => closeConfirm(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-black text-gray-900">{confirmState.title}</h2>
            {confirmState.message && <p className="mt-2 text-gray-600 whitespace-pre-line">{confirmState.message}</p>}
            <div className="mt-6 flex gap-2">
              <button onClick={() => closeConfirm(false)} className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-600 font-bold hover:bg-gray-200">
                취소
              </button>
              <button
                onClick={() => closeConfirm(true)}
                className={`flex-1 py-3 rounded-xl font-bold text-white ${confirmState.danger ? "bg-red-600 hover:bg-red-700" : "bg-brand hover:bg-brand-dark"}`}
              >
                {confirmState.confirmText ?? "확인"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
