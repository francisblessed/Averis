import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";

export function Messages({ patientId, title }: { patientId: string; title?: string }) {
  const { user } = useAuth();
  const [list, setList] = useState<any[]>([]);
  const [body, setBody] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const reload = () => api(`/patients/${patientId}/messages`).then(setList);
  useEffect(() => { reload(); }, [patientId]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [list]);

  const send = async () => {
    if (!body.trim()) return;
    await api(`/patients/${patientId}/messages`, { method: "POST", body: JSON.stringify({ body }) });
    setBody("");
    reload();
  };

  return (
    <Card className="flex flex-col h-[60vh]">
      <CardContent className="p-4 flex-1 overflow-y-auto space-y-2">
        {title && <div className="text-sm font-semibold text-muted-foreground">{title}</div>}
        {list.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No messages yet.</p>}
        {list.map((m) => {
          const mine = m.fromUserId === user?.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-lg px-3 py-2 ${mine ? "bg-teal text-white" : "bg-muted"}`}>
                <div className={`text-xs ${mine ? "text-white/70" : "text-muted-foreground"}`}>{m.fromName}</div>
                <p className="text-sm">{m.body}</p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </CardContent>
      <div className="border-t p-3 flex gap-2">
        <Input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a message…" onKeyDown={(e) => e.key === "Enter" && send()} />
        <Button onClick={send} className="bg-teal hover:bg-teal/90"><Send className="h-4 w-4" /></Button>
      </div>
    </Card>
  );
}

export default function PatientMessagesPage() {
  const [d, setD] = useState<any | null>(null);
  useEffect(() => { api("/dashboard/patient").then(setD); }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;
  return (
    <div className="p-6 lg:p-8 max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Messages</h1>
        <p className="text-muted-foreground mt-1">Secure messaging with {d.provider?.name ?? "your provider"}.</p>
      </div>
      <Messages patientId={d.patient.id} />
    </div>
  );
}
