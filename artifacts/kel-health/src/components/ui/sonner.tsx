import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      duration={4000}
      richColors={false}
      toastOptions={{
        classNames: {
          toast: "rounded-lg shadow-lg px-4 py-3 text-sm font-medium text-white flex items-start gap-3",
          title: "font-semibold",
          description: "opacity-80 text-xs mt-0.5",
        },
      }}
    />
  );
}

export { toast } from "sonner";
