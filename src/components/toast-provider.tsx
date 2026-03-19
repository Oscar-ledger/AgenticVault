"use client";

import * as React from "react";
import { Toast, ToastDescription, ToastTitle, ToastProvider as RadixToastProvider, ToastViewport } from "@/components/ui/toast";

type ToastState = { title: string; description?: string } | null;

const ToastContext = React.createContext<{
  toast: (title: string, description?: string) => void;
}>({ toast: () => {} });

export function useAppToast() {
  return React.useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = React.useState<ToastState>(null);
  const toast = React.useCallback((title: string, description?: string) => {
    setMessage({ title, description });
    setTimeout(() => setMessage(null), 5000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      <RadixToastProvider duration={5000}>
        {children}
        <ToastViewport />
        {message && (
          <Toast open onOpenChange={(open) => { if (!open) setMessage(null); }}>
            <ToastTitle>{message.title}</ToastTitle>
            {message.description && <ToastDescription>{message.description}</ToastDescription>}
          </Toast>
        )}
      </RadixToastProvider>
    </ToastContext.Provider>
  );
}
