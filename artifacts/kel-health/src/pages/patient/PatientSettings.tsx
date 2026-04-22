import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

const TRADITIONS = [
  { value: "", label: "Use my faith tradition on file" },
  { value: "christianity", label: "Christianity (non-denominational)" },
  { value: "catholic", label: "Catholic" },
  { value: "islam", label: "Islam" },
  { value: "judaism", label: "Judaism" },
  { value: "buddhism", label: "Buddhism" },
  { value: "hinduism", label: "Hinduism" },
  { value: "mindfulness", label: "Mindfulness / Meditation" },
  { value: "indigenous", label: "Indigenous / Traditional" },
  { value: "secular", label: "Secular / Non-religious" },
];

interface ContentSettings {
  dailyContentEnabled: boolean;
  weeklyChallengeEnabled: boolean;
  contentTraditionOverride: string | null;
  contentNotificationTime: string | null;
  faithTradition: string | null;
}

function Toggle({
  checked,
  onChange,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  id: string;
}) {
  return (
    <button
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${
        checked ? "bg-teal-500" : "bg-gray-300"
      }`}
      style={checked ? { background: "#00B4A0" } : {}}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export default function PatientSettings() {
  const qc = useQueryClient();

  const { data: settings, isLoading } = useQuery<ContentSettings>({
    queryKey: ["content-settings"],
    queryFn: () => api<ContentSettings>("/content-settings"),
  });

  const [form, setForm] = useState({
    dailyContentEnabled: true,
    weeklyChallengeEnabled: true,
    contentTraditionOverride: "",
    contentNotificationTime: "",
  });

  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        dailyContentEnabled: settings.dailyContentEnabled ?? true,
        weeklyChallengeEnabled: settings.weeklyChallengeEnabled ?? true,
        contentTraditionOverride: settings.contentTraditionOverride ?? "",
        contentNotificationTime: settings.contentNotificationTime ?? "",
      });
    }
  }, [settings]);

  const mutation = useMutation({
    mutationFn: (payload: typeof form) =>
      api("/content-settings", {
        method: "PUT",
        body: JSON.stringify({
          dailyContentEnabled: payload.dailyContentEnabled,
          weeklyChallengeEnabled: payload.weeklyChallengeEnabled,
          contentTraditionOverride: payload.contentTraditionOverride || null,
          contentNotificationTime: payload.contentNotificationTime || null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["content-settings"] });
      qc.invalidateQueries({ queryKey: ["daily-content"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
        Loading settings…
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#1B2B4B" }}>
          Wellness Content Settings
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Customize your daily wellness &amp; spiritual content experience.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Daily Content Card</h2>

          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div>
              <label htmlFor="toggle-content" className="font-medium text-gray-700 text-sm cursor-pointer">
                Show daily content card
              </label>
              <p className="text-xs text-gray-400 mt-0.5">
                Receive a personalized wellness &amp; spiritual reflection each day.
              </p>
            </div>
            <Toggle
              id="toggle-content"
              checked={form.dailyContentEnabled}
              onChange={(v) => setForm((f) => ({ ...f, dailyContentEnabled: v }))}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <label htmlFor="toggle-challenge" className="font-medium text-gray-700 text-sm cursor-pointer">
                Show Monday weekly challenge
              </label>
              <p className="text-xs text-gray-400 mt-0.5">
                A 7-day wellness challenge appears each Monday on your dashboard.
              </p>
            </div>
            <Toggle
              id="toggle-challenge"
              checked={form.weeklyChallengeEnabled}
              onChange={(v) => setForm((f) => ({ ...f, weeklyChallengeEnabled: v }))}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-gray-800 mb-1">
            Spiritual &amp; Cultural Tradition
          </h2>
          {settings?.faithTradition && (
            <p className="text-xs text-teal-700 bg-teal-50 rounded px-2 py-1 mb-3 inline-block">
              On file: {settings.faithTradition}
            </p>
          )}
          <p className="text-xs text-gray-400 mb-3">
            Your content is tailored to your faith tradition by default. Override it here if you'd
            like a different spiritual lens for your content.
          </p>
          <select
            value={form.contentTraditionOverride}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                contentTraditionOverride: (e.target as HTMLSelectElement).value,
              }))
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-teal-400 focus:outline-none"
          >
            {TRADITIONS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-gray-800 mb-1">
            Preferred Reflection Time
          </h2>
          <p className="text-xs text-gray-400 mb-3">
            Set your preferred time for daily wellness content (for future notification support).
          </p>
          <input
            type="time"
            value={form.contentNotificationTime}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                contentNotificationTime: (e.target as HTMLInputElement).value,
              }))
            }
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-teal-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-60"
            style={{ background: "#00B4A0" }}
          >
            {mutation.isPending ? "Saving…" : "Save Preferences"}
          </button>
          {saved && (
            <span className="text-sm font-medium" style={{ color: "#00B4A0" }}>
              Preferences saved!
            </span>
          )}
          {mutation.isError && (
            <span className="text-sm text-red-500">Failed to save. Please try again.</span>
          )}
        </div>
      </form>
    </div>
  );
}
