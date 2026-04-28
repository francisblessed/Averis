import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Users, AlertTriangle, DollarSign, ArrowUp, ArrowDown, RefreshCw, Link2 } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

type BillingStats = {
  mrr: number;
  mrrHistory: { month: string; mrr: number }[];
  tierCounts: { basic: number; pro: number; clinical: number; enterprise: number };
  totalActive: number;
  failedPaymentCount: number;
  churnRate: number;
  newThisMonth: number;
  newLastMonth: number;
  connectedProvidersCount: number;
  stripeConfigured: boolean;
  packageRevenue?: number;
  payoutVolume?: number;
};

const TIER_COLORS: Record<string, string> = {
  basic: "bg-gray-100 text-gray-700",
  pro: "bg-[hsl(var(--green))]/10 text-[hsl(var(--green))]",
  clinical: "bg-navy/10 text-navy",
  enterprise: "bg-spirit/10 text-spirit",
};
const TIER_LABELS: Record<string, string> = {
  basic: "Basic Listing",
  pro: "Pro Provider",
  clinical: "Pro + Clinical",
  enterprise: "Enterprise",
};
const TIER_PRICES: Record<string, number> = {
  basic: 4900,
  pro: 12400,
  clinical: 17400,
  enterprise: 29900,
};

function fmt(cents: number) {
  return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0 })}`;
}
function pct(val: number, prev: number) {
  if (prev === 0) return null;
  const delta = ((val - prev) / prev) * 100;
  return { up: delta >= 0, label: `${Math.abs(delta).toFixed(0)}%` };
}

function Stat({
  label, value, sub, icon: Icon, accent, delta,
}: {
  label: string; value: string; sub?: string; icon: any; accent?: string; delta?: { up: boolean; label: string } | null;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{label}</div>
            <div className="text-3xl font-bold text-navy mt-1.5 tabular-nums">{value}</div>
            {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
            {delta && (
              <div className={`flex items-center gap-1 text-xs font-semibold mt-1 ${delta.up ? "text-green-600" : "text-red-500"}`}>
                {delta.up ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                {delta.label} vs last month
              </div>
            )}
          </div>
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${accent ?? "bg-teal/10 text-teal"}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-lg shadow-lg px-3 py-2 text-xs">
      <div className="font-semibold text-navy mb-1">{label}</div>
      <div className="text-[hsl(var(--green))]">MRR: {fmt(payload[0].value)}</div>
    </div>
  );
}

export default function AdminPayments() {
  const [stats, setStats] = useState<BillingStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api<BillingStats>("/admin/billing/stats")
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <div className="p-8 text-muted-foreground">Loading payment data…</div>;
  if (!stats) return <div className="p-8 text-destructive">Failed to load payment data.</div>;

  const newDelta = pct(stats.newThisMonth, stats.newLastMonth);

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-navy">Payments & Subscriptions</h1>
          <p className="text-muted-foreground mt-1">Real-time view of platform subscription revenue and payouts.</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-navy transition-colors">
          <RefreshCw className="h-3.5 w-3.5" />Refresh
        </button>
      </div>

      {!stats.stripeConfigured && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-lg border border-amber-300 bg-amber-50">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">Stripe is not configured — data shown is estimated from database records only. Add <code className="font-mono text-xs">STRIPE_SECRET_KEY</code> to enable live Stripe data.</p>
        </div>
      )}

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Monthly Recurring Revenue"
          value={fmt(stats.mrr)}
          sub="From active subscriptions"
          icon={DollarSign}
          accent="bg-teal/10 text-teal"
        />
        <Stat
          label="Active Subscriptions"
          value={String(stats.totalActive)}
          sub={`${stats.connectedProvidersCount} with Stripe Connect`}
          icon={Users}
          accent="bg-navy/10 text-navy"
        />
        <Stat
          label="New This Month"
          value={String(stats.newThisMonth)}
          icon={TrendingUp}
          accent="bg-spirit/10 text-spirit"
          delta={newDelta}
        />
        <Stat
          label="Failed Payments"
          value={String(stats.failedPaymentCount)}
          sub={`${stats.churnRate}% churn rate`}
          icon={AlertTriangle}
          accent={stats.failedPaymentCount > 0 ? "bg-red-50 text-red-500" : "bg-gray-100 text-gray-500"}
        />
      </div>

      {/* MRR Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">MRR Trend — last 12 months</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={stats.mrrHistory} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9CA3AF" }} />
              <YAxis tickFormatter={(v) => `$${(v / 100).toLocaleString()}`} tick={{ fontSize: 11, fill: "#9CA3AF" }} width={72} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="mrr"
                stroke="hsl(var(--green))"
                strokeWidth={2.5}
                dot={{ fill: "hsl(var(--green))", r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tier breakdown + secondary stats */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Active subscriptions by tier</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(["basic", "pro", "clinical", "enterprise"] as const).map((tier) => {
              const count = stats.tierCounts[tier] ?? 0;
              const tierMrr = count * TIER_PRICES[tier];
              const maxCount = Math.max(...Object.values(stats.tierCounts), 1);
              return (
                <div key={tier}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${TIER_COLORS[tier]}`}>{TIER_LABELS[tier]}</span>
                      <span className="text-sm font-semibold text-navy">{count}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{fmt(tierMrr)}/mo</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[hsl(var(--green))] transition-all"
                      style={{ width: `${(count / maxCount) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Revenue & payouts this month</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-gray-50">
              <div>
                <div className="text-sm font-medium text-navy">Subscription MRR</div>
                <div className="text-xs text-muted-foreground mt-0.5">All active plan tiers</div>
              </div>
              <div className="text-lg font-bold text-navy">{fmt(stats.mrr)}</div>
            </div>
            {stats.stripeConfigured && (
              <>
                <div className="flex items-center justify-between py-3 border-b border-gray-50">
                  <div>
                    <div className="text-sm font-medium text-navy">Wellness Package revenue</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Patient package purchases</div>
                  </div>
                  <div className="text-lg font-bold text-navy">{fmt(stats.packageRevenue ?? 0)}</div>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div>
                    <div className="text-sm font-medium text-navy">Direct session payments</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Passed through to providers</div>
                  </div>
                  <div className="text-lg font-bold text-navy">{fmt(stats.payoutVolume ?? 0)}</div>
                </div>
              </>
            )}
            {!stats.stripeConfigured && (
              <div className="text-xs text-muted-foreground py-4 text-center">
                Connect Stripe to see package and session revenue.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Churn & Connect */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Churn rate</div>
              <div className="text-2xl font-bold text-navy mt-0.5">{stats.churnRate}%</div>
              <div className="text-xs text-muted-foreground">Cancellations this month</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-[hsl(var(--green))]/10 flex items-center justify-center shrink-0">
              <Link2 className="h-5 w-5 text-[hsl(var(--green))]" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Stripe Connect</div>
              <div className="text-2xl font-bold text-navy mt-0.5">{stats.connectedProvidersCount}</div>
              <div className="text-xs text-muted-foreground">Providers with payouts enabled</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-navy/10 flex items-center justify-center shrink-0">
              <TrendingUp className="h-5 w-5 text-navy" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">New subs last month</div>
              <div className="text-2xl font-bold text-navy mt-0.5">{stats.newLastMonth}</div>
              <div className="text-xs text-muted-foreground">vs {stats.newThisMonth} this month</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
