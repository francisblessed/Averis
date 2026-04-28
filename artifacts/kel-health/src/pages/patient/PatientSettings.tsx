import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/sonner";
import {
  User, Bell, MessageSquare, ShieldCheck, HelpCircle,
  Save, Loader2, Check, ChevronRight, Phone, Mail, ExternalLink,
} from "lucide-react";

// ─── Toggle ───────────────────────────────────────────────────────────────────
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${checked ? "bg-teal-500" : "bg-gray-200"}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`} />
    </button>
  );
}

function SettingRow({ label, description, checked, onChange }: {
  label: string; description?: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b last:border-0">
      <div>
        <p className="text-sm font-medium text-navy">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

// ─── PROFILE TAB ─────────────────────────────────────────────────────────────
function ProfileTab() {
  const { user } = useAuth();
  const [form, setForm] = useState({ firstName: "", lastName: "", pronouns: "", phone: "", dateOfBirth: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api("/dashboard/patient").then((r: any) => {
      const p = r.patient;
      const parts = (p.name ?? "").split(" ");
      setForm({
        firstName: parts[0] ?? "",
        lastName: parts.slice(1).join(" ") ?? "",
        pronouns: p.pronouns ?? "",
        phone: p.phone ?? "",
        dateOfBirth: p.dateOfBirth ? new Date(p.dateOfBirth).toISOString().slice(0, 10) : "",
      });
    }).catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api("/patients/me/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: `${form.firstName} ${form.lastName}`.trim(),
          pronouns: form.pronouns,
          phone: form.phone,
          dateOfBirth: form.dateOfBirth || null,
        }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      toast.success("Profile updated!");
    } catch {
      toast.error("Could not save profile.");
    } finally { setSaving(false); }
  };

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4 max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4 text-teal-600" /> Personal Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs mb-1.5 block">First name</Label>
              <Input value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
            </div>
            <div>
              <Label className="text-xs mb-1.5 block">Last name</Label>
              <Input value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
            </div>
          </div>
          <div>
            <Label className="text-xs mb-1.5 block">Email address</Label>
            <Input value={user?.email ?? ""} disabled className="bg-muted text-muted-foreground" />
            <p className="text-xs text-muted-foreground mt-1">Contact support to change your email.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs mb-1.5 block">Pronouns</Label>
              <Input value={form.pronouns} onChange={(e) => set("pronouns", e.target.value)} placeholder="she/her, he/him…" />
            </div>
            <div>
              <Label className="text-xs mb-1.5 block">Phone number</Label>
              <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 555 000 0000" />
            </div>
          </div>
          <div>
            <Label className="text-xs mb-1.5 block">Date of birth</Label>
            <Input type="date" value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} className="w-44" />
          </div>
          <Button onClick={save} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : saved ? <Check className="h-4 w-4 mr-1.5 text-green-200" /> : <Save className="h-4 w-4 mr-1.5" />}
            {saved ? "Saved!" : "Save changes"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── NOTIFICATIONS TAB ────────────────────────────────────────────────────────
function NotificationsTab() {
  const qc = useQueryClient();
  const { data: settings } = useQuery<any>({
    queryKey: ["content-settings"],
    queryFn: () => api("/content-settings"),
  });

  const [notifs, setNotifs] = useState({
    dailyContentEnabled: true,
    weeklyChallengeEnabled: true,
    appointmentReminders: true,
    messageNotifications: true,
    milestoneAlerts: true,
    careTeamUpdates: true,
    contentNotificationTime: "08:00",
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setNotifs((n) => ({
        ...n,
        dailyContentEnabled: settings.dailyContentEnabled ?? true,
        weeklyChallengeEnabled: settings.weeklyChallengeEnabled ?? true,
        contentNotificationTime: settings.contentNotificationTime ?? "08:00",
      }));
    }
  }, [settings]);

  const save = async () => {
    setSaving(true);
    try {
      await api("/content-settings", {
        method: "PUT",
        body: JSON.stringify({
          dailyContentEnabled: notifs.dailyContentEnabled,
          weeklyChallengeEnabled: notifs.weeklyChallengeEnabled,
          contentNotificationTime: notifs.contentNotificationTime || null,
        }),
      });
      qc.invalidateQueries({ queryKey: ["content-settings"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      toast.success("Notification settings saved!");
    } finally { setSaving(false); }
  };

  const toggle = (k: keyof typeof notifs) => setNotifs((n) => ({ ...n, [k]: !n[k] }));

  return (
    <div className="space-y-4 max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Bell className="h-4 w-4 text-teal-600" /> Wellness Content
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SettingRow label="Daily content" description="Faith-aligned tips, affirmations, and challenges" checked={notifs.dailyContentEnabled} onChange={() => toggle("dailyContentEnabled")} />
          <SettingRow label="Weekly challenges" description="Goal-based wellness challenges personalized for you" checked={notifs.weeklyChallengeEnabled} onChange={() => toggle("weeklyChallengeEnabled")} />
          <div className="pt-3">
            <Label className="text-xs mb-1.5 block">Preferred notification time</Label>
            <Input type="time" value={notifs.contentNotificationTime} onChange={(e) => setNotifs((n) => ({ ...n, contentNotificationTime: e.target.value }))} className="w-32 text-sm" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Bell className="h-4 w-4 text-teal-600" /> Account & Care Notifications
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SettingRow label="Appointment reminders" description="Get reminded 24h and 1h before your sessions" checked={notifs.appointmentReminders} onChange={() => toggle("appointmentReminders")} />
          <SettingRow label="Message notifications" description="Alerts when your provider sends a message" checked={notifs.messageNotifications} onChange={() => toggle("messageNotifications")} />
          <SettingRow label="Milestone & achievement alerts" description="Celebrate when you hit wellness goals" checked={notifs.milestoneAlerts} onChange={() => toggle("milestoneAlerts")} />
          <SettingRow label="Care team updates" description="Notified when your care team changes" checked={notifs.careTeamUpdates} onChange={() => toggle("careTeamUpdates")} />
        </CardContent>
      </Card>

      <Button onClick={save} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
        {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : saved ? <Check className="h-4 w-4 mr-1.5" /> : <Save className="h-4 w-4 mr-1.5" />}
        {saved ? "Saved!" : "Save notification settings"}
      </Button>
    </div>
  );
}

// ─── CONVERSATIONS TAB ────────────────────────────────────────────────────────
function ConversationsTab() {
  const [prefs, setPrefs] = useState({
    allowProviderMessages: true,
    allowGroupMessages: false,
    shareJournalWithProvider: false,
    autoReadReceipts: true,
    messagePreview: true,
  });
  const [saved, setSaved] = useState(false);

  const toggle = (k: keyof typeof prefs) => setPrefs((p) => ({ ...p, [k]: !p[k] }));

  const save = () => {
    localStorage.setItem("kel-conv-prefs", JSON.stringify(prefs));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    toast.success("Conversation preferences saved!");
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("kel-conv-prefs");
      if (saved) setPrefs(JSON.parse(saved));
    } catch {}
  }, []);

  return (
    <div className="space-y-4 max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-teal-600" /> Messaging Preferences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SettingRow label="Allow provider messages" description="Your care team can send you direct messages" checked={prefs.allowProviderMessages} onChange={() => toggle("allowProviderMessages")} />
          <SettingRow label="Allow group/community messages" description="Messages from cultural and wellness groups" checked={prefs.allowGroupMessages} onChange={() => toggle("allowGroupMessages")} />
          <SettingRow label="Share journal with provider" description="Providers can see your journal entries if you choose" checked={prefs.shareJournalWithProvider} onChange={() => toggle("shareJournalWithProvider")} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-teal-600" /> Display Preferences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SettingRow label="Read receipts" description="Let senders know when you've read their message" checked={prefs.autoReadReceipts} onChange={() => toggle("autoReadReceipts")} />
          <SettingRow label="Message preview" description="Show preview of messages in notifications" checked={prefs.messagePreview} onChange={() => toggle("messagePreview")} />
        </CardContent>
      </Card>

      <Button onClick={save} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
        {saved ? <><Check className="h-4 w-4 mr-1.5" /> Saved!</> : <><Save className="h-4 w-4 mr-1.5" /> Save preferences</>}
      </Button>
    </div>
  );
}

// ─── PRIVACY TAB ─────────────────────────────────────────────────────────────
function PrivacyTab() {
  const qc = useQueryClient();

  const { data: privacy } = useQuery<any>({
    queryKey: ["privacy-settings"],
    queryFn: () => api("/privacy-settings"),
  });

  const [form, setForm] = useState({
    shareActivityLog: true,
    allowPartnerClinicAccess: false,
    allowDataForResearch: false,
    showProfileInCommunity: true,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (privacy) {
      setForm((f) => ({
        ...f,
        shareActivityLog: privacy.shareActivityLog ?? true,
        allowPartnerClinicAccess: privacy.allowPartnerClinicAccess ?? false,
      }));
    }
  }, [privacy]);

  const toggle = (k: keyof typeof form) => setForm((f) => ({ ...f, [k]: !f[k] }));

  const save = async () => {
    setSaving(true);
    try {
      await api("/privacy-settings", {
        method: "PUT",
        body: JSON.stringify({
          shareActivityLog: form.shareActivityLog,
          allowPartnerClinicAccess: form.allowPartnerClinicAccess,
        }),
      });
      qc.invalidateQueries({ queryKey: ["privacy-settings"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      toast.success("Privacy settings saved!");
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-4 max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-600" /> Who Can See Your Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SettingRow label="Share activity log with care team" description="Providers on your care team can see your logged wellness activities" checked={form.shareActivityLog} onChange={() => toggle("shareActivityLog")} />
          <SettingRow label="Allow partner clinic access" description="Your records may be shared with affiliated partner providers" checked={form.allowPartnerClinicAccess} onChange={() => toggle("allowPartnerClinicAccess")} />
          <SettingRow label="Allow anonymized data for research" description="Help improve culturally responsive care — your identity is never shared" checked={form.allowDataForResearch} onChange={() => toggle("allowDataForResearch")} />
          <SettingRow label="Show profile in community directory" description="Other community members can find you in cultural groups" checked={form.showProfileInCommunity} onChange={() => toggle("showProfileInCommunity")} />
        </CardContent>
      </Card>

      <Card className="border-amber-200 bg-amber-50/30">
        <CardContent className="pt-4 pb-4">
          <div className="flex gap-3">
            <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-navy">Your data is protected</p>
              <p className="text-xs text-muted-foreground mt-1">
                Kel Health follows HIPAA standards. Your health data is encrypted, never sold, and only accessible to providers explicitly on your care team.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Button onClick={save} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
        {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : saved ? <Check className="h-4 w-4 mr-1.5" /> : <Save className="h-4 w-4 mr-1.5" />}
        {saved ? "Saved!" : "Save privacy settings"}
      </Button>
    </div>
  );
}

// ─── HELP TAB ─────────────────────────────────────────────────────────────────
function HelpTab() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const FAQs = [
    {
      q: "How do I find a culturally matched provider?",
      a: "Go to Marketplace in the sidebar and use the Cultural Match filter. Providers are ranked by cultural competency, heritage background, and language — you can filter to find the closest match for your needs.",
    },
    {
      q: "Who can see my health data?",
      a: "Only providers who are actively on your care team can see your logs, journal entries, mood data, and holistic scores. Go to Settings → Privacy to review exactly what is shared.",
    },
    {
      q: "How do I add or remove a provider from my care team?",
      a: "Visit My Care Team in the sidebar. You can browse provider profiles and request to add someone to your team. To remove someone, open their profile on your care team page and select Disconnect.",
    },
    {
      q: "What is a Holistic Score?",
      a: "Your Holistic Score is a composite of your activity across all 5 wellness pillars: Mind, Body, Nutrition, Spirit, and Community. It updates as you log activities and is visible on your Dashboard.",
    },
    {
      q: "How do I log a meal?",
      a: "Go to Health Profile → Nutrition tab. You can type in a meal name, add calories/protein manually, or use the Scan button to take a photo of your food.",
    },
    {
      q: "Can I share my journal with my provider?",
      a: "Yes — on the journal entry, toggle Share with provider. You can also control this globally in Settings → Conversations.",
    },
    {
      q: "How do I cancel or reschedule an appointment?",
      a: "Go to My Visits in the sidebar to see upcoming sessions. You can reschedule or cancel through there, or message your provider directly via Messages.",
    },
  ];

  return (
    <div className="space-y-4 max-w-lg">
      {/* FAQ */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-teal-600" /> Frequently Asked Questions
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {FAQs.map((f, i) => (
            <div key={i}>
              <button
                className="w-full flex items-center justify-between py-3 text-left gap-2"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                <span className="text-sm font-medium text-navy">{f.q}</span>
                <ChevronRight className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${openFaq === i ? "rotate-90" : ""}`} />
              </button>
              {openFaq === i && (
                <p className="text-sm text-muted-foreground pb-3 leading-relaxed">{f.a}</p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Contact Support */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Phone className="h-4 w-4 text-teal-600" /> Contact Support
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <a
            href="mailto:support@kelhealth.com"
            className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted transition-colors"
          >
            <Mail className="h-5 w-5 text-teal-600" />
            <div>
              <p className="text-sm font-medium text-navy">Email support</p>
              <p className="text-xs text-muted-foreground">support@kelhealth.com · Typically reply within 24h</p>
            </div>
            <ExternalLink className="h-4 w-4 text-muted-foreground ml-auto" />
          </a>
          <a
            href="tel:+18005551234"
            className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted transition-colors"
          >
            <Phone className="h-5 w-5 text-teal-600" />
            <div>
              <p className="text-sm font-medium text-navy">Phone support</p>
              <p className="text-xs text-muted-foreground">1-800-555-1234 · Mon–Fri 9am–6pm EST</p>
            </div>
            <ExternalLink className="h-4 w-4 text-muted-foreground ml-auto" />
          </a>
          <div className="text-center pt-2">
            <Badge variant="outline" className="text-xs">Version 2.1.0 · HIPAA Compliant</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── PAGE SHELL ───────────────────────────────────────────────────────────────
export default function PatientSettings() {
  const TABS = [
    { value: "profile",       label: "Profile",       icon: User         },
    { value: "notifications", label: "Notifications", icon: Bell         },
    { value: "conversations", label: "Conversations", icon: MessageSquare},
    { value: "privacy",       label: "Privacy",       icon: ShieldCheck  },
    { value: "help",          label: "Help",          icon: HelpCircle   },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your profile, notifications, and privacy preferences.</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="grid grid-cols-5 w-full">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <TabsTrigger key={t.value} value={t.value} className="flex flex-col gap-0.5 py-2 h-auto">
                <Icon className="h-4 w-4" />
                <span className="text-[10px] hidden sm:block">{t.label}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="profile"       className="mt-4"><ProfileTab       /></TabsContent>
        <TabsContent value="notifications" className="mt-4"><NotificationsTab /></TabsContent>
        <TabsContent value="conversations" className="mt-4"><ConversationsTab /></TabsContent>
        <TabsContent value="privacy"       className="mt-4"><PrivacyTab       /></TabsContent>
        <TabsContent value="help"          className="mt-4"><HelpTab          /></TabsContent>
      </Tabs>
    </div>
  );
}
