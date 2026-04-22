import { Loader2, Check, AlertCircle } from "lucide-react";
import type { AutoSaveStatus } from "@/lib/useAutoSave";
import { cn } from "@/lib/utils";

export function AutoSaveIndicator({ status }: { status: AutoSaveStatus }) {
  if (status === "idle") return null;
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-full transition-all",
        status === "saving" && "text-muted-foreground bg-muted",
        status === "saved" && "text-teal bg-teal/10",
        status === "error" && "text-destructive bg-destructive/10",
      )}
    >
      {status === "saving" && <Loader2 className="h-3 w-3 animate-spin" />}
      {status === "saved" && <Check className="h-3 w-3" />}
      {status === "error" && <AlertCircle className="h-3 w-3" />}
      {status === "saving" && "Saving…"}
      {status === "saved" && "Saved"}
      {status === "error" && "Save failed"}
    </div>
  );
}
