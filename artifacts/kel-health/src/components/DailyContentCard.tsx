import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Bookmark, Share2, PenLine, BookmarkCheck, Loader2, ChevronDown, ChevronUp, Dumbbell } from "lucide-react";
import { toast } from "@/components/ui/sonner";

const DOMAIN_STYLES: Record<string, { bg: string; border: string; badge: string; icon: string }> = {
  Mind:      { bg: "bg-purple-50",  border: "border-[#7F77DD]/30", badge: "bg-[#7F77DD]/15 text-[#7F77DD]",  icon: "🧠" },
  Body:      { bg: "bg-teal-50",    border: "border-teal/30",       badge: "bg-teal/15 text-teal",            icon: "💚" },
  Nutrition: { bg: "bg-green-50",   border: "border-[#639922]/30",  badge: "bg-[#639922]/15 text-[#639922]",  icon: "🌿" },
  Spirit:    { bg: "bg-amber-50",   border: "border-[#BA7517]/30",  badge: "bg-[#BA7517]/15 text-[#BA7517]",  icon: "✨" },
  Community: { bg: "bg-blue-50",    border: "border-[#378ADD]/30",  badge: "bg-[#378ADD]/15 text-[#378ADD]",  icon: "🤝" },
};

interface DailyData {
  content: any;
  challenge: string | null;
  showChallenge: boolean;
  lowestDomain: string;
  savedIds: string[];
}

export function DailyContentCard() {
  const [data, setData] = useState<DailyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [showReflect, setShowReflect] = useState(false);
  const [showChallenge, setShowChallenge] = useState(false);
  const [reflectText, setReflectText] = useState("");
  const [savingReflect, setSavingReflect] = useState(false);

  const cacheKey = `kel-daily-content-${new Date().toISOString().slice(0, 10)}`;

  const load = useCallback(async () => {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        setData(parsed);
        if (parsed?.content) setIsSaved(parsed.savedIds?.includes(parsed.content.id));
        setLoading(false);
      }
    } catch {
    }
    try {
      const d = await api("/daily-content");
      setData(d);
      if (d?.content) {
        setIsSaved(d.savedIds?.includes(d.content.id));
        try { localStorage.setItem(cacheKey, JSON.stringify(d)); } catch {}
      }
    } catch {
      if (!localStorage.getItem(cacheKey)) setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <Card className="border-teal/20">
        <CardContent className="p-6 flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading your daily message…
        </CardContent>
      </Card>
    );
  }

  if (!data?.content) return null;

  const { content, challenge } = data;
  const domain = content.domainTag ?? "Spirit";
  const style = DOMAIN_STYLES[domain] ?? DOMAIN_STYLES.Spirit;

  const handleSave = async () => {
    try {
      const result = await api(`/daily-content/${content.id}/save`, { method: "POST" });
      setIsSaved(result.saved);
      toast(result.saved ? "Saved to your collection" : "Removed from saved", {
        style: { background: result.saved ? "#277458" : undefined, color: result.saved ? "white" : undefined },
      });
    } catch {
      toast("Could not save — please try again", { style: { background: "#E8593C", color: "white" } });
    }
  };

  const handleShare = () => {
    const text = `"${content.quoteText}"\n— ${content.source}`;
    navigator.clipboard.writeText(text).then(() => {
      toast("Copied to clipboard", { style: { background: "#277458", color: "white" } });
    }).catch(() => {
      toast("Could not copy to clipboard", { style: { background: "#E8593C", color: "white" } });
    });
  };

  const handleReflect = async () => {
    if (!reflectText.trim()) return;
    setSavingReflect(true);
    try {
      await api("/journal/reflect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Reflection: ${content.source}`,
          content: reflectText.trim(),
          domainTag: domain,
        }),
      });
      toast("Reflection saved to your private journal", { style: { background: "#277458", color: "white" } });
      setReflectText("");
      setShowReflect(false);
    } catch {
      toast("Could not save reflection", { style: { background: "#E8593C", color: "white" } });
    } finally {
      setSavingReflect(false);
    }
  };

  return (
    <div className="space-y-3">
      <Card className={`border ${style.border} ${style.bg}`}>
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl" aria-hidden="true">{style.icon}</span>
              <div>
                <div className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Your Daily Message</div>
                <Badge className={`text-xs mt-0.5 ${style.badge} border-0`}>{domain}</Badge>
              </div>
            </div>
          </div>

          <blockquote className="text-lg sm:text-xl font-medium text-navy leading-relaxed mb-2">
            "{content.quoteText}"
          </blockquote>
          <p className="text-sm font-semibold text-muted-foreground mb-3">— {content.source}</p>
          <p className="text-sm text-muted-foreground italic leading-relaxed">{content.reflection}</p>

          <div className="flex flex-wrap gap-2 mt-5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSave}
              className={isSaved ? "border-teal text-teal" : ""}
              aria-label={isSaved ? "Remove from saved" : "Save this message"}
            >
              {isSaved
                ? <><BookmarkCheck className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />Saved</>
                : <><Bookmark className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />Save this</>
              }
            </Button>
            <Button variant="outline" size="sm" onClick={handleShare} aria-label="Copy quote to clipboard">
              <Share2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />Share
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowReflect(v => !v)}
              aria-expanded={showReflect}
              aria-label="Open reflection journal"
            >
              <PenLine className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              {showReflect ? "Close" : "Reflect"}
            </Button>
            {(challenge) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowChallenge(v => !v)}
                aria-expanded={showChallenge}
                aria-label="View weekly wellness challenge"
              >
                <Dumbbell className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                {showChallenge ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                &nbsp;Weekly Challenge
              </Button>
            )}
          </div>

          {showReflect && (
            <div className="mt-4 space-y-2" role="region" aria-label="Daily reflection journal">
              <Textarea
                placeholder="What does today's message stir in you? Write freely — this is private to you."
                value={reflectText}
                onChange={e => setReflectText(e.target.value)}
                className="min-h-[100px] text-sm"
                aria-label="Your private reflection"
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="bg-[hsl(var(--green))] text-white hover:bg-[hsl(var(--green))]/90"
                  onClick={handleReflect}
                  disabled={savingReflect || !reflectText.trim()}
                >
                  {savingReflect ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" aria-hidden="true" /> : null}
                  Save to Journal
                </Button>
                <Button size="sm" variant="ghost" onClick={() => { setShowReflect(false); setReflectText(""); }}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {showChallenge && challenge && (
            <div className="mt-4 rounded-lg border border-dashed border-amber-300 bg-amber-50 p-4">
              <div className="flex items-center gap-2 mb-1">
                <Dumbbell className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-600">Weekly Wellness Challenge</span>
              </div>
              <p className="text-sm font-medium text-amber-900">{challenge}</p>
              <p className="text-xs text-amber-700 mt-1">Focused on your {data.lowestDomain} wellness — where you have the most room to grow right now.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
