import { useCallback, useEffect, useRef, useState } from "react";
import { api, apiUrl, tokenStorage } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, Bot, User, AlertTriangle, Sparkles, Phone } from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  flaggedCrisis?: boolean;
  createdAt: string;
}

function TypingIndicator() {
  return (
    <div className="flex gap-2 items-start">
      <div className="h-8 w-8 rounded-full bg-[#277458] flex items-center justify-center shrink-0">
        <Bot className="h-4 w-4 text-white" />
      </div>
      <div className="rounded-2xl rounded-tl-sm bg-white border px-4 py-3 flex items-center gap-1.5">
        <span className="text-sm text-muted-foreground italic">Kel AI is thinking</span>
        <span className="flex gap-0.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-[#277458] animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === "user";

  if (msg.flaggedCrisis && !isUser) {
    return (
      <div className="flex gap-2 items-start">
        <div className="h-8 w-8 rounded-full bg-red-500 flex items-center justify-center shrink-0">
          <AlertTriangle className="h-4 w-4 text-white" />
        </div>
        <div className="rounded-2xl rounded-tl-sm bg-red-50 border border-red-200 px-4 py-3 max-w-[85%]">
          <p className="text-sm font-semibold text-red-700 mb-1 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" /> Urgent Support
          </p>
          <p className="text-sm text-red-800 whitespace-pre-wrap leading-relaxed">{msg.content}</p>
          <a
            href="tel:988"
            className="mt-3 flex items-center gap-2 text-sm font-bold text-white bg-red-600 rounded-lg px-3 py-2 w-fit hover:bg-red-700 transition-colors"
          >
            <Phone className="h-4 w-4" /> Call or Text 988
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex gap-2 items-end ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div
        className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
          isUser ? "bg-[#0A1628]" : "bg-[#277458]"
        }`}
      >
        {isUser ? <User className="h-4 w-4 text-white" /> : <Bot className="h-4 w-4 text-white" />}
      </div>
      <div
        className={`rounded-2xl px-4 py-3 max-w-[80%] text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? "bg-[#0A1628] text-white rounded-br-sm"
            : "bg-white border rounded-bl-sm text-[#0A1628]"
        }`}
      >
        {msg.content}
      </div>
    </div>
  );
}

export default function WellnessCoach() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [limitReached, setLimitReached] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    api("/ai/wellness-coach/messages")
      .then((msgs: ChatMessage[]) => setMessages(msgs))
      .catch(() => setMessages([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, streamingContent, scrollToBottom]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `tmp-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((m) => [...m, userMsg]);
    setInput("");
    setSending(true);
    setStreamingContent("");

    try {
      const token = tokenStorage.get();
      const resp = await fetch(apiUrl("/ai/wellness-coach/message"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ message: text }),
      });

      if (resp.status === 429) {
        setLimitReached(true);
        setSending(false);
        return;
      }

      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }

      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullContent = "";
      let isCrisis = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) {
              fullContent += data.content;
              setStreamingContent(fullContent);
            }
            if (data.crisis) isCrisis = true;
            if (data.done) {
              const assistantMsg: ChatMessage = {
                id: `tmp-ai-${Date.now()}`,
                role: "assistant",
                content: fullContent,
                flaggedCrisis: isCrisis,
                createdAt: new Date().toISOString(),
              };
              setMessages((m) => [...m, assistantMsg]);
              setStreamingContent("");
            }
          } catch {}
        }
      }
    } catch (err) {
      console.error("Wellness coach error:", err);
      setMessages((m) => [
        ...m,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "I'm having a little trouble connecting right now. Please try again in a moment. 💙",
          createdAt: new Date().toISOString(),
        },
      ]);
      setStreamingContent("");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] max-w-2xl mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-[#277458] flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#0A1628]">Wellness Coach</h1>
              <p className="text-xs text-muted-foreground">Your personal wellness companion</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-[10px] bg-[#277458]/10 text-[#277458]">
            Powered by Kel AI
          </Badge>
        </div>
      </div>

      {/* Prominent safety card — required above chat */}
      <div className="rounded-xl border-2 border-amber-300 bg-[#FFF8E1] px-4 py-4 mb-3 shrink-0 space-y-2">
        <p className="text-sm font-bold text-amber-900 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          IMPORTANT: Wellness Support Only
        </p>
        <p className="text-sm text-amber-800 leading-relaxed">
          The Kel AI Wellness Companion is for <strong>wellness support only</strong>. It is not a crisis service and cannot replace emergency care.
        </p>
        <p className="text-sm text-amber-900 font-semibold leading-relaxed">
          If you are experiencing a mental health emergency, suicidal thoughts, or thoughts of harming yourself or others — stop and call 911 or text 988 now.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <a href="tel:988" className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 text-white text-xs font-bold px-3 py-1.5 hover:bg-red-700 transition-colors">
            <Phone className="h-3.5 w-3.5" /> Text or Call 988
          </a>
          <a href="tel:911" className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 text-white text-xs font-bold px-3 py-1.5 hover:bg-amber-800 transition-colors">
            <Phone className="h-3.5 w-3.5" /> Call 911
          </a>
        </div>
      </div>

      {/* Daily limit warning */}
      {limitReached && (
        <div className="rounded-lg bg-muted border px-3 py-2 text-sm text-muted-foreground mb-3 shrink-0">
          You've reached your daily limit of 20 messages. Come back tomorrow! 💙
        </div>
      )}

      {/* Messages */}
      <Card className="flex-1 overflow-hidden mb-3">
        <CardContent className="p-4 h-full overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full gap-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading your conversation…
            </div>
          ) : messages.length === 0 && !streamingContent ? (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-center py-8">
              <div className="h-16 w-16 rounded-2xl bg-[#277458]/10 flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-[#277458]" />
              </div>
              <div>
                <p className="font-semibold text-[#0A1628]">Hi, I'm your Kel Wellness Coach!</p>
                <p className="text-sm text-muted-foreground mt-1 max-w-xs">
                  I'm here to support you between sessions — celebrating your wins, sharing coping strategies, and cheering you on. What's on your mind today?
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center mt-2">
                {[
                  "How do I stay motivated? 💪",
                  "I need a coping strategy 🧘",
                  "Celebrate my progress! 🎉",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    className="text-xs border rounded-full px-3 py-1.5 hover:bg-[#277458]/10 hover:border-[#277458] transition-colors text-[#0A1628]"
                    onClick={() => { setInput(prompt); textareaRef.current?.focus(); }}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <MessageBubble key={msg.id} msg={msg} />
              ))}
              {sending && !streamingContent && <TypingIndicator />}
              {streamingContent && (
                <div className="flex gap-2 items-start">
                  <div className="h-8 w-8 rounded-full bg-[#277458] flex items-center justify-center shrink-0">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div className="rounded-2xl rounded-tl-sm bg-white border px-4 py-3 max-w-[80%] text-sm leading-relaxed text-[#0A1628] whitespace-pre-wrap">
                    {streamingContent}
                    <span className="inline-block w-1.5 h-3.5 bg-[#277458] ml-0.5 animate-pulse rounded-sm" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Input */}
      <div className="flex gap-2 items-end shrink-0">
        <Textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Share what's on your mind… (Enter to send)"
          rows={2}
          disabled={sending || limitReached}
          className="resize-none flex-1"
        />
        <Button
          onClick={sendMessage}
          disabled={!input.trim() || sending || limitReached}
          className="bg-[#277458] hover:bg-[#277458]/90 h-[60px] w-12 px-0 shrink-0"
          aria-label="Send message"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
      <p className="text-[10px] text-muted-foreground text-center mt-1.5">
        Powered by Kel AI · Not a substitute for professional care
      </p>
    </div>
  );
}
