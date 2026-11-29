import { create } from 'zustand';

export type ToastVariant = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  message: string;
  variant: ToastVariant;
}

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  danger?: boolean;
}

interface ConfirmState extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

interface FeedbackState {
  toasts: Toast[];
  confirmState: ConfirmState | null;
  pushToast: (message: string, variant: ToastVariant) => void;
  removeToast: (id: number) => void;
  openConfirm: (options: ConfirmOptions) => Promise<boolean>;
  closeConfirm: (ok: boolean) => void;
}

const TOAST_DURATION = 2500;
let toastSeq = 0;

export const useFeedbackStore = create<FeedbackState>((set, get) => ({
  toasts: [],
  confirmState: null,

  pushToast: (message, variant) => {
    const id = ++toastSeq;
    set((state) => ({ toasts: [...state.toasts, { id, message, variant }] }));
    setTimeout(() => get().removeToast(id), TOAST_DURATION);
  },

  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  // window.confirm처럼 await로 결과를 받을 수 있게 Promise로 감싼다
  openConfirm: (options) =>
    new Promise<boolean>((resolve) => {
      get().confirmState?.resolve(false);
      set({ confirmState: { ...options, resolve } });
    }),

  closeConfirm: (ok) => {
    get().confirmState?.resolve(ok);
    set({ confirmState: null });
  },
}));

export const toast = {
  success: (message: string) => useFeedbackStore.getState().pushToast(message, 'success'),
  error: (message: string) => useFeedbackStore.getState().pushToast(message, 'error'),
  info: (message: string) => useFeedbackStore.getState().pushToast(message, 'info'),
};

export const confirmDialog = (options: ConfirmOptions) => useFeedbackStore.getState().openConfirm(options);
