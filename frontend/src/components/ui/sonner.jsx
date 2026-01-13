import { Toaster as Sonner, toast } from "sonner"
import { useTheme } from "@/contexts/ThemeContext"

const Toaster = ({
  ...props
}) => {
  const { theme = "light" } = useTheme()

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white dark:group-[.toaster]:bg-slate-900 group-[.toaster]:text-slate-900 dark:group-[.toaster]:text-slate-100 group-[.toaster]:border-slate-200 dark:group-[.toaster]:border-slate-800 group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-slate-500 dark:group-[.toast]:text-slate-400",
          actionButton:
            "group-[.toast]:bg-emerald-600 group-[.toast]:text-white",
          cancelButton:
            "group-[.toast]:bg-slate-100 dark:group-[.toast]:bg-slate-800 group-[.toast]:text-slate-900 dark:group-[.toast]:text-slate-100",
          success: "group-[.toast]:bg-emerald-50 dark:group-[.toast]:bg-emerald-900/20 group-[.toast]:text-emerald-900 dark:group-[.toast]:text-emerald-100 group-[.toast]:border-emerald-200 dark:group-[.toast]:border-emerald-800",
          error: "group-[.toast]:bg-red-50 dark:group-[.toast]:bg-red-900/20 group-[.toast]:text-red-900 dark:group-[.toast]:text-red-100 group-[.toast]:border-red-200 dark:group-[.toast]:border-red-800",
        },
      }}
      {...props} />
  );
}

export { Toaster, toast }
