import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { LogOut, User, Building2, Bell, Users, UserPlus, Save, Loader2 } from "lucide-react";
import { toast } from "@/components/ui/sonner";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold text-navy">Settings</h1>
        <p className="text-muted-foreground mt-1">
          {isAdmin ? "Manage your practice, notifications, and team." : "Manage your account preferences."}
        </p>
      </div>

      {isAdmin && <PracticeSettingsSection />}
      {isAdmin && <NotificationSettingsSection />}
      {isAdmin && <UserManagementSection />}

      <AccountSection user={user} logout={logout} />
    </div>
  );
}

function PracticeSettingsSection() {
  const [form, setForm] = useState({ name: "Kel Holistic Care", phone: "", address: "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));
    setSaving(false);
    toast.success("Practice settings saved.", { style: { background: "#277458", color: "#fff" } });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-[hsl(var(--green))]" aria-hidden="true" /> Practice Settings
        </CardTitle>
        <CardDescription>Basic information about your practice.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="practice-name">Practice name</Label>
            <Input id="practice-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <Label htmlFor="practice-phone">Phone number</Label>
            <Input id="practice-phone" type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="(555) 000-0000" />
          </div>
        </div>
        <div>
          <Label htmlFor="practice-address">Address</Label>
          <Input id="practice-address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="123 Wellness Ave, City, State 00000" />
        </div>
        <div>
          <Label htmlFor="practice-logo">Practice logo</Label>
          <Input id="practice-logo" type="file" accept="image/*" className="cursor-pointer" />
          <p className="text-xs text-muted-foreground mt-1">PNG or SVG, max 1MB. Displayed in patient-facing materials.</p>
        </div>
        <Button onClick={save} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
          {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" aria-hidden="true" /> Saving…</> : <><Save className="h-4 w-4 mr-1.5" aria-hidden="true" /> Save Practice Settings</>}
        </Button>
      </CardContent>
    </Card>
  );
}

function NotificationSettingsSection() {
  const [settings, setSettings] = useState({
    review30: true,
    review90: true,
    rxFollowup: true,
  });
  const [saving, setSaving] = useState(false);

  const toggle = (key: keyof typeof settings) => setSettings((s) => ({ ...s, [key]: !s[key] }));

  const save = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 400));
    setSaving(false);
    toast.success("Notification preferences saved.", { style: { background: "#277458", color: "#fff" } });
  };

  const notifications = [
    {
      key: "review30" as const,
      label: "30-day check-in reminders",
      description: "Email reminders when a patient is due for a 30-day wellness review.",
    },
    {
      key: "review90" as const,
      label: "90-day Kel Review reminders",
      description: "Email reminders when a patient is due for their full quarterly review.",
    },
    {
      key: "rxFollowup" as const,
      label: "Wellness Rx follow-up alerts",
      description: "Alerts when an active Wellness Rx is past the 28-day follow-up window.",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-[hsl(var(--green))]" aria-hidden="true" /> Notification Settings
        </CardTitle>
        <CardDescription>Control which automated email reminders are sent to providers.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {notifications.map((n) => (
          <div key={n.key} className="flex items-start justify-between gap-4">
            <div className="space-y-0.5">
              <Label htmlFor={`notif-${n.key}`} className="text-sm font-medium cursor-pointer">{n.label}</Label>
              <p className="text-xs text-muted-foreground">{n.description}</p>
            </div>
            <Switch
              id={`notif-${n.key}`}
              checked={settings[n.key]}
              onCheckedChange={() => toggle(n.key)}
              aria-label={n.label}
            />
          </div>
        ))}
        <Button onClick={save} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
          {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" aria-hidden="true" /> Saving…</> : <><Save className="h-4 w-4 mr-1.5" aria-hidden="true" /> Save Notifications</>}
        </Button>
      </CardContent>
    </Card>
  );
}

function UserManagementSection() {
  const [providers, setProviders] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [showInvite, setShowInvite] = useState(false);

  useEffect(() => { api("/providers").then(setProviders); }, []);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setInviting(true);
    await new Promise((r) => setTimeout(r, 700));
    setInviting(false);
    setInviteEmail("");
    setShowInvite(false);
    toast.success(`Invitation sent to ${inviteEmail}.`, { style: { background: "#277458", color: "#fff" } });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[hsl(var(--green))]" aria-hidden="true" /> User Management
            </CardTitle>
            <CardDescription className="mt-1">{providers.length} providers on staff.</CardDescription>
          </div>
          <Button
            size="sm"
            className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90"
            onClick={() => setShowInvite((v) => !v)}
          >
            <UserPlus className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" /> Invite Provider
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showInvite && (
          <form onSubmit={invite} className="flex gap-2 p-3 rounded-lg border bg-muted/30">
            <div className="flex-1">
              <Label htmlFor="invite-email" className="sr-only">Provider email address</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="provider@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={inviting} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 shrink-0">
              {inviting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : "Send invite"}
            </Button>
          </form>
        )}
        <div className="divide-y">
          {providers.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-3 gap-4">
              <div>
                <div className="font-medium text-sm text-navy">{p.name}</div>
                <div className="text-xs text-muted-foreground">{p.email} · {p.credentials}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{p.patientCount} patients</Badge>
                <Badge className="bg-[hsl(var(--green))] text-white text-[10px]">Active</Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function AccountSection({ user, logout }: { user: any; logout: () => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5 text-[hsl(var(--green))]" aria-hidden="true" /> Account
        </CardTitle>
        <CardDescription>Your personal account details.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="account-name">Name</Label>
            <Input id="account-name" defaultValue={user?.name} disabled aria-disabled="true" />
          </div>
          <div>
            <Label htmlFor="account-email">Email</Label>
            <Input id="account-email" defaultValue={user?.email} disabled aria-disabled="true" />
          </div>
        </div>
        <div>
          <Label htmlFor="account-role">Role</Label>
          <Input id="account-role" value={user?.role ?? ""} disabled className="capitalize" aria-disabled="true" />
        </div>
        <div className="pt-2">
          <Button variant="outline" onClick={logout} className="text-destructive border-destructive/30 hover:bg-destructive/10">
            <LogOut className="h-4 w-4 mr-2" aria-hidden="true" /> Sign out
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
