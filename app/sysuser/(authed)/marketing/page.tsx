"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Plus, Upload } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Drawer } from "@/components/ui/drawer";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DateInput, todayLocal } from "@/components/ui/date-input";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { NumberInput } from "@/components/ui/number-input";
import { Pagination } from "@/components/ui/pagination";
import { SkeletonRows } from "@/components/ui/skeleton";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Tabs, TabList, Tab } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { lastUsed, rememberLastUsed, useMe } from "@/components/sysuser/use-me";
import { readApiError, confirmDiscard } from "@/components/sysuser/people-api";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { formatNpr } from "@/lib/format";

interface SpendRow {
  id: string;
  dateAd: string;
  dateBs: string;
  platform: string;
  campaignName: string | null;
  amountSpent: number;
  currency: string;
  fxRate: number;
  amountNpr: number;
  results: number | null;
  source: string;
}

interface SocialRow {
  id: string;
  periodBs: string;
  platform: string;
  followers: number | null;
  newFollowers: number | null;
  posts: number | null;
  reach: number | null;
  engagementRate: number | null;
  source: string;
}

interface ContentRow {
  id: string;
  date: string;
  dateBs: string;
  platform: string;
  contentType: string;
  topic: string | null;
  reach: number | null;
  likes: number | null;
  engagementRate: number | null;
}

const AD_PLATFORMS = ["facebook", "instagram", "tiktok", "google", "youtube"];
const SOCIAL_PLATFORMS = ["instagram", "facebook", "tiktok", "youtube"];
const CONTENT_KINDS = ["Post", "Reel", "Story", "Carousel", "Video"];
const CURRENCIES = ["AUD", "USD", "NPR"];
const PAGE_SIZE = 50;

const LABELS: Record<string, string> = { tiktok: "TikTok", youtube: "YouTube" };
const cap = (s: string) => LABELS[s] ?? s.charAt(0).toUpperCase() + s.slice(1);
const platformOptions = (list: string[]) => list.map((p) => ({ value: p, label: cap(p) }));
const num = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-IN"));
const day = (iso: string) => iso.slice(0, 10);

type TabKey = "ad_spend" | "social" | "content";
type Drawers = null | "spend" | "social" | "content" | "import";

const TAB_API: Record<TabKey, string> = {
  ad_spend: "/api/sysuser/marketing/ad-spend",
  social: "/api/sysuser/marketing/social-metrics",
  content: "/api/sysuser/marketing/content-log",
};

function MarketingPage() {
  const toast = useToast();
  const me = useMe();
  // The API needs the staff role; a viewer sees the nav entry but every call is refused.
  const canWrite = !!me?.user?.role && me.user.role !== "viewer";
  const { state, set } = useListState({ tab: "ad_spend", page: "1" });
  const tab = (["ad_spend", "social", "content"].includes(state.tab) ? state.tab : "ad_spend") as TabKey;
  const page = Math.max(1, Number(state.page) || 1);

  const [spend, setSpend] = useState<SpendRow[]>([]);
  const [social, setSocial] = useState<SocialRow[]>([]);
  const [content, setContent] = useState<ContentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [spendStats, setSpendStats] = useState({
    totalNpr: 0,
    totalResults: 0,
    costPerResultNpr: null as number | null,
    byPlatform: [] as { platform: string; amountNpr: number; results: number }[],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const reqId = useRef(0);

  const [drawer, setDrawer] = useState<Drawers>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const blankSpend = () => {
    const currency = lastUsed("ad-currency") || "AUD";
    const rate = Number(lastUsed(`ad-fx-${currency}`));
    return {
      dateAd: todayLocal(),
      platform: lastUsed("ad-platform") || "facebook",
      campaignName: "",
      amountSpent: null as number | null,
      currency,
      fxRate: (rate > 0 ? rate : currency === "NPR" ? 1 : null) as number | null,
      impressions: null as number | null,
      results: null as number | null,
    };
  };
  const [spendForm, setSpendForm] = useState(blankSpend);
  const blankSocial = () => ({
    periodAd: todayLocal(),
    platform: "instagram",
    followers: null as number | null,
    newFollowers: null as number | null,
    posts: null as number | null,
    reach: null as number | null,
    impressions: null as number | null,
    engagementRate: null as number | null,
  });
  const blankContent = () => ({
    date: todayLocal(),
    platform: "instagram",
    contentType: "Post",
    topic: "",
    reach: null as number | null,
    likes: null as number | null,
    engagementRate: null as number | null,
  });
  const [socialForm, setSocialForm] = useState(blankSocial);
  const [contentForm, setContentForm] = useState(blankContent);
  const [importForm, setImportForm] = useState({ kind: "ad_spend", csv: "" });
  const [importResult, setImportResult] = useState<{ imported: number; skipped: string[] } | null>(null);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`${TAB_API[tab]}?page=${page}&limit=${PAGE_SIZE}`);
      if (!res.ok) throw new Error((await readApiError(res, "")).message || `Request failed (${res.status})`);
      const j = await res.json();
      if (id !== reqId.current) return;
      setTotal(j.total ?? 0);
      // A deep link past the last page lands on the last one, not on an empty list.
      if (page > 1 && (j.total ?? 0) > 0 && (j.spend ?? j.metrics ?? j.entries ?? []).length === 0) {
        set({ page: String(Math.ceil(j.total / PAGE_SIZE)) });
        return;
      }
      if (tab === "ad_spend") {
        setSpend(j.spend ?? []);
        setSpendStats({
          totalNpr: j.totalNpr ?? 0,
          totalResults: j.totalResults ?? 0,
          costPerResultNpr: j.costPerResultNpr ?? null,
          byPlatform: j.byPlatform ?? [],
        });
      } else if (tab === "social") setSocial(j.metrics ?? []);
      else setContent(j.entries ?? []);
    } catch (e) {
      if (id !== reqId.current) return;
      setLoadError(e instanceof Error && e.message ? e.message : "Check your connection and try again.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [tab, page, set]);

  useEffect(() => {
    load();
  }, [load]);

  useScrollRestore(!loading);

  const formFor = (d: Drawers) =>
    JSON.stringify(d === "spend" ? spendForm : d === "social" ? socialForm : d === "content" ? contentForm : d === "import" ? importForm.csv : null);
  const initialForm = useRef("");
  const dirty = drawer !== null && formFor(drawer) !== initialForm.current;
  useUnsavedGuard(dirty);
  // Backdrop tap, X, Cancel and Escape all come here: typed input is never dropped silently.
  const closeDrawer = async () => {
    if (await confirmDiscard(dirty)) setDrawer(null);
  };

  const openDrawer = (d: Exclude<Drawers, null>) => {
    setFormError(null);
    setFieldErrors({});
    // Every drawer opens blank: Log post is an append, so stale values would file a duplicate.
    const sp = d === "spend" ? blankSpend() : spendForm;
    const so = d === "social" ? blankSocial() : socialForm;
    const co = d === "content" ? blankContent() : contentForm;
    if (d === "spend") setSpendForm(sp);
    if (d === "social") setSocialForm(so);
    if (d === "content") setContentForm(co);
    if (d === "import") {
      setImportResult(null);
      setImportForm({ kind: tab === "social" ? "social_metrics" : "ad_spend", csv: "" });
    }
    initialForm.current = JSON.stringify(
      d === "spend" ? sp : d === "social" ? so : d === "content" ? co : d === "import" ? "" : null,
    );
    setDrawer(d);
  };

  const submit = async (
    url: string,
    method: "POST" | "PUT",
    body: unknown,
    done: string,
    fallback: string,
    again: Exclude<Drawers, null>,
  ) => {
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await readApiError(res, fallback);
        setFormError(err.message);
        setFieldErrors(err.fields);
        return false;
      }
      toast.toast({
        title: done,
        variant: "success",
        action: { label: "Add another", onClick: () => openDrawer(again) },
      });
      setDrawer(null);
      if (page !== 1) set({ page: "1" });
      else load();
      return true;
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const previewNpr = (() => {
    const a = spendForm.amountSpent;
    const r = spendForm.fxRate;
    if (a === null || r === null || a < 0 || r <= 0) return null;
    return Math.round(a * r);
  })();

  const saveSpend = async () => {
    const f = spendForm;
    if (f.amountSpent === null) return setFieldErrors({ amountSpent: "Enter the amount" });
    if (f.currency.trim().length !== 3) return setFieldErrors({ currency: "Use a 3-letter code, e.g. AUD" });
    if (f.fxRate === null || f.fxRate <= 0)
      return setFieldErrors({ fxRate: "Enter the rate. Without it the NPR figure would be wrong" });
    const ok = await submit(
      TAB_API.ad_spend,
      "POST",
      {
        dateAd: new Date(f.dateAd).toISOString(),
        platform: f.platform,
        campaignName: f.campaignName.trim() || null,
        amountSpent: f.amountSpent,
        currency: f.currency.trim().toUpperCase(),
        fxRate: f.fxRate,
        impressions: f.impressions,
        results: f.results,
      },
      "Ad spend recorded",
      "Could not save the spend row",
      "spend",
    );
    if (ok) {
      rememberLastUsed("ad-platform", f.platform);
      rememberLastUsed("ad-currency", f.currency.trim().toUpperCase());
      rememberLastUsed(`ad-fx-${f.currency.trim().toUpperCase()}`, String(f.fxRate));
    }
  };

  const saveSocial = () =>
    submit(
      TAB_API.social,
      "PUT",
      {
        periodAd: new Date(socialForm.periodAd).toISOString(),
        platform: socialForm.platform,
        followers: socialForm.followers,
        newFollowers: socialForm.newFollowers,
        posts: socialForm.posts,
        reach: socialForm.reach,
        impressions: socialForm.impressions,
        engagementRate: socialForm.engagementRate,
      },
      "Month saved",
      "Could not save the month",
      "social",
    );

  const saveContent = () =>
    submit(
      TAB_API.content,
      "POST",
      {
        date: new Date(contentForm.date).toISOString(),
        platform: contentForm.platform,
        contentType: contentForm.contentType,
        topic: contentForm.topic.trim() || null,
        reach: contentForm.reach,
        likes: contentForm.likes,
        engagementRate: contentForm.engagementRate,
      },
      "Post logged",
      "Could not save the post",
      "content",
    );

  const runImport = async () => {
    if (!importForm.csv.trim()) {
      setFieldErrors({ csv: "Paste the CSV first" });
      return;
    }
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/sysuser/marketing/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(importForm),
      });
      if (!res.ok) {
        setFormError((await readApiError(res, "Import failed")).message);
        return;
      }
      const j = await res.json();
      setImportResult({ imported: j.imported, skipped: j.skipped ?? [] });
      initialForm.current = JSON.stringify(importForm.csv); // imported: nothing left to lose
      toast.success(`Imported ${j.imported} row${j.imported === 1 ? "" : "s"}`);
      if (page !== 1) set({ page: "1" });
      else load();
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const dash = <span className="text-xs text-ink-soft">—</span>;

  const spendColumns: Column<SpendRow>[] = [
    {
      key: "date",
      header: "Date",
      render: (r) => (
        <div>
          <div>{r.dateBs}</div>
          <div className="text-xs text-ink-soft">{day(r.dateAd)}</div>
        </div>
      ),
    },
    { key: "platform", header: "Platform", mobile: "badge", render: (r) => cap(r.platform) },
    { key: "campaign", header: "Campaign", render: (r) => r.campaignName ?? dash },
    {
      key: "spent",
      header: "Spent",
      align: "right",
      render: (r) => (
        <div>
          <div>
            {r.amountSpent.toLocaleString()} {r.currency}
          </div>
          <div className="text-xs text-ink-soft">@ {r.fxRate}</div>
        </div>
      ),
    },
    { key: "npr", header: "NPR", align: "right", render: (r) => formatNpr(r.amountNpr) },
    { key: "results", header: "Results", align: "right", render: (r) => r.results ?? dash },
    {
      key: "source",
      header: "Source",
      mobile: "hide",
      render: (r) => <Badge tone={r.source === "csv_import" ? "neutral" : "muted"}>{r.source}</Badge>,
    },
  ];

  const socialColumns: Column<SocialRow>[] = [
    { key: "period", header: "Month", render: (r) => r.periodBs },
    { key: "platform", header: "Platform", mobile: "badge", render: (r) => cap(r.platform) },
    {
      key: "followers",
      header: "Followers",
      align: "right",
      render: (r) => (
        <div>
          <div>{num(r.followers)}</div>
          {r.newFollowers != null && (
            <div className="text-xs text-ink-soft">
              {r.newFollowers > 0 ? "+" : ""}
              {r.newFollowers}
            </div>
          )}
        </div>
      ),
    },
    { key: "posts", header: "Posts", align: "right", render: (r) => num(r.posts) },
    { key: "reach", header: "Reach", align: "right", render: (r) => num(r.reach) },
    {
      key: "engagement",
      header: "Engagement",
      align: "right",
      render: (r) => (r.engagementRate != null ? `${r.engagementRate}%` : "—"),
    },
    {
      key: "source",
      header: "Source",
      mobile: "hide",
      render: (r) => <Badge tone="muted">{r.source}</Badge>,
    },
  ];

  const contentColumns: Column<ContentRow>[] = [
    {
      key: "date",
      header: "Date",
      render: (r) => (
        <div>
          <div>{r.dateBs}</div>
          <div className="text-xs text-ink-soft">{day(r.date)}</div>
        </div>
      ),
    },
    { key: "platform", header: "Platform", mobile: "badge", render: (r) => cap(r.platform) },
    { key: "type", header: "Type", render: (r) => r.contentType },
    { key: "topic", header: "Topic", render: (r) => r.topic ?? dash },
    { key: "reach", header: "Reach", align: "right", render: (r) => num(r.reach) },
    { key: "likes", header: "Likes", align: "right", render: (r) => num(r.likes) },
    {
      key: "engagement",
      header: "Engagement",
      align: "right",
      render: (r) => (r.engagementRate != null ? `${r.engagementRate}%` : "—"),
    },
  ];

  const addLabel = tab === "ad_spend" ? "Record spend" : tab === "social" ? "Add month" : "Log post";
  const addTarget: Exclude<Drawers, null> = tab === "ad_spend" ? "spend" : tab === "social" ? "social" : "content";
  const addButton = (variant: "primary" | "secondary" = "primary") => (
    <Button variant={variant} icon={<Plus size={14} />} onClick={() => openDrawer(addTarget)}>
      {addLabel}
    </Button>
  );

  const currencyChoice = CURRENCIES.includes(spendForm.currency) ? spendForm.currency : "other";
  const setCurrency = (c: string) =>
    setSpendForm((f) => {
      if (c === "other") return { ...f, currency: "", fxRate: null };
      const remembered = Number(lastUsed(`ad-fx-${c}`));
      return { ...f, currency: c, fxRate: c === "NPR" ? 1 : remembered > 0 ? remembered : null };
    });

  const body = () => {
    if (loadError) return <ErrorState title="Could not load this tab" description={loadError} onRetry={load} />;
    if (loading) return <SkeletonRows label="Loading" />;
    if (tab === "ad_spend")
      return spend.length === 0 ? (
        <EmptyState
          title="No ad spend recorded"
          description="Record a day, or import the Meta export."
          action={canWrite ? addButton("secondary") : undefined}
        />
      ) : (
        <DataTable columns={spendColumns} rows={spend} rowKey={(r) => r.id} label="Ad spend" />
      );
    if (tab === "social")
      return social.length === 0 ? (
        <EmptyState
          title="No social figures yet"
          description="Add a month by hand, or import the monthly sheet."
          action={canWrite ? addButton("secondary") : undefined}
        />
      ) : (
        <DataTable columns={socialColumns} rows={social} rowKey={(r) => r.id} label="Social metrics" />
      );
    return content.length === 0 ? (
      <EmptyState title="Nothing in the content log" description="Log what was published and how it did." action={canWrite ? addButton("secondary") : undefined} />
    ) : (
      <DataTable columns={contentColumns} rows={content} rowKey={(r) => r.id} label="Content log" />
    );
  };

  const hasRows = !loading && !loadError && total > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ads & social"
        actions={
          <>
            {canWrite && tab !== "content" && (
              <Button variant="secondary" icon={<Upload size={14} />} onClick={() => openDrawer("import")}>
                Import CSV
              </Button>
            )}
            {canWrite && addButton()}
          </>
        }
      />

      <Tabs defaultValue="ad_spend" value={tab} onValueChange={(v) => set({ tab: v, page: "1" })}>
        <TabList>
          <Tab value="ad_spend">Ad spend</Tab>
          <Tab value="social">Social metrics</Tab>
          <Tab value="content">Content log</Tab>
        </TabList>
      </Tabs>

      {tab === "ad_spend" && !loadError && (
        <>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <Stat label="Spend (NPR)" value={formatNpr(spendStats.totalNpr)} />
            <Stat label="Results" value={spendStats.totalResults.toLocaleString("en-IN")} />
            <Stat
              label="Cost per result"
              value={spendStats.costPerResultNpr === null ? "—" : formatNpr(spendStats.costPerResultNpr)}
            />
          </div>
          {spendStats.byPlatform.length > 0 && (
            <Card>
              <div className="flex flex-wrap gap-x-6 gap-y-2 p-4 text-sm">
                {spendStats.byPlatform.map((p) => (
                  <div key={p.platform}>
                    <span className="text-ink-soft">{cap(p.platform)}:</span> {formatNpr(p.amountNpr)}
                    {p.results > 0 && <span className="text-ink-soft"> · {p.results} results</span>}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      <div>
        {body()}
        {hasRows && (
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={(p) => set({ page: String(p) })}
          />
        )}
      </div>

      <Drawer
        open={drawer === "spend"}
        onOpenChange={(o) => !o && closeDrawer()}
        title="Record ad spend"
        description="One row per campaign per day. Recording the same day again corrects it."
        footer={
          <>
            <Button variant="secondary" onClick={closeDrawer}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveSpend} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && <Banner tone="error" title={formError} />}
          <Field label="Date" required error={fieldErrors.dateAd}>
            <DateInput value={spendForm.dateAd} onChange={(v) => setSpendForm({ ...spendForm, dateAd: v ?? todayLocal() })} showToday />
          </Field>
          <Field label="Platform" required>
            <SegmentedControl
              aria-label="Platform"
              value={spendForm.platform}
              onChange={(v) => setSpendForm({ ...spendForm, platform: v })}
              options={platformOptions(AD_PLATFORMS)}
            />
          </Field>
          <Field label="Campaign" error={fieldErrors.campaignName}>
            <TextInput
              value={spendForm.campaignName}
              onChange={(e) => setSpendForm({ ...spendForm, campaignName: e.target.value })}
              placeholder="Shrawan push"
            />
          </Field>
          <Field label="Currency" required hint="Meta exports in AUD" error={fieldErrors.currency}>
            <div className="space-y-2">
              <SegmentedControl
                aria-label="Currency"
                value={currencyChoice}
                onChange={setCurrency}
                options={[...CURRENCIES.map((c) => ({ value: c, label: c })), { value: "other", label: "Other" }]}
              />
              {currencyChoice === "other" && (
                <TextInput
                  aria-label="Currency code"
                  value={spendForm.currency}
                  maxLength={3}
                  autoCapitalize="characters"
                  onChange={(e) => setSpendForm({ ...spendForm, currency: e.target.value.toUpperCase() })}
                  placeholder="GBP"
                />
              )}
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount spent" required error={fieldErrors.amountSpent}>
              <NumberInput
                value={spendForm.amountSpent}
                onChange={(v) => setSpendForm({ ...spendForm, amountSpent: v })}
                min={0}
                step={0.5}
                placeholder="100"
              />
            </Field>
            <Field label="FX rate" required hint="1 unit = ? NPR" error={fieldErrors.fxRate}>
              <NumberInput
                value={spendForm.fxRate}
                onChange={(v) => setSpendForm({ ...spendForm, fxRate: v })}
                min={0}
                step={0.5}
                placeholder="89.5"
              />
            </Field>
          </div>
          <div className="border border-line p-3 text-sm">
            <span className="text-ink-soft">Files as: </span>
            {previewNpr === null ? (
              <span className="text-ink-soft">needs an amount and a rate</span>
            ) : (
              <span className="font-medium">{formatNpr(previewNpr)}</span>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Impressions" error={fieldErrors.impressions}>
              <NumberInput value={spendForm.impressions} onChange={(v) => setSpendForm({ ...spendForm, impressions: v })} min={0} />
            </Field>
            <Field label="Results" error={fieldErrors.results}>
              <NumberInput value={spendForm.results} onChange={(v) => setSpendForm({ ...spendForm, results: v })} min={0} />
            </Field>
          </div>
        </div>
      </Drawer>

      <Drawer
        open={drawer === "social"}
        onOpenChange={(o) => !o && closeDrawer()}
        title="Add a month of social figures"
        description="One row per month per platform. Saving the same month again corrects it."
        footer={
          <>
            <Button variant="secondary" onClick={closeDrawer}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveSocial} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && <Banner tone="error" title={formError} />}
          <Field label="Month" required hint={`Filed under the calendar month ${socialForm.periodAd.slice(0, 7)} (not the Nepali month)`} error={fieldErrors.periodAd}>
            <DateInput value={socialForm.periodAd} onChange={(v) => setSocialForm({ ...socialForm, periodAd: v ?? todayLocal() })} />
          </Field>
          <Field label="Platform" required>
            <SegmentedControl
              aria-label="Platform"
              value={socialForm.platform}
              onChange={(v) => setSocialForm({ ...socialForm, platform: v })}
              options={platformOptions(SOCIAL_PLATFORMS)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Followers" error={fieldErrors.followers}>
              <NumberInput value={socialForm.followers} onChange={(v) => setSocialForm({ ...socialForm, followers: v })} min={0} />
            </Field>
            <Field label="New followers" hint="Use the minus button if they lost some" error={fieldErrors.newFollowers}>
              <NumberInput value={socialForm.newFollowers} onChange={(v) => setSocialForm({ ...socialForm, newFollowers: v })} />
            </Field>
            <Field label="Posts" error={fieldErrors.posts}>
              <NumberInput value={socialForm.posts} onChange={(v) => setSocialForm({ ...socialForm, posts: v })} min={0} />
            </Field>
            <Field label="Reach" error={fieldErrors.reach}>
              <NumberInput value={socialForm.reach} onChange={(v) => setSocialForm({ ...socialForm, reach: v })} min={0} />
            </Field>
            <Field label="Impressions" error={fieldErrors.impressions}>
              <NumberInput value={socialForm.impressions} onChange={(v) => setSocialForm({ ...socialForm, impressions: v })} min={0} />
            </Field>
            <Field label="Engagement rate (%)" error={fieldErrors.engagementRate}>
              <NumberInput
                value={socialForm.engagementRate}
                onChange={(v) => setSocialForm({ ...socialForm, engagementRate: v })}
                min={0}
                max={1000}
                step={0.5}
              />
            </Field>
          </div>
        </div>
      </Drawer>

      <Drawer
        open={drawer === "content"}
        onOpenChange={(o) => !o && closeDrawer()}
        title="Log a post"
        description="What was published, and how it did."
        footer={
          <>
            <Button variant="secondary" onClick={closeDrawer}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveContent} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && <Banner tone="error" title={formError} />}
          <Field label="Date" required error={fieldErrors.date}>
            <DateInput value={contentForm.date} onChange={(v) => setContentForm({ ...contentForm, date: v ?? todayLocal() })} showToday />
          </Field>
          <Field label="Platform" required>
            <SegmentedControl
              aria-label="Platform"
              value={contentForm.platform}
              onChange={(v) => setContentForm({ ...contentForm, platform: v })}
              options={platformOptions(SOCIAL_PLATFORMS)}
            />
          </Field>
          <Field label="Kind" required>
            <SegmentedControl
              aria-label="Kind of post"
              value={contentForm.contentType}
              onChange={(v) => setContentForm({ ...contentForm, contentType: v })}
              options={CONTENT_KINDS.map((k) => ({ value: k, label: k }))}
            />
          </Field>
          <Field label="Topic" error={fieldErrors.topic}>
            <TextInput
              value={contentForm.topic}
              onChange={(e) => setContentForm({ ...contentForm, topic: e.target.value })}
              placeholder="Singing bowl care"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Reach" error={fieldErrors.reach}>
              <NumberInput value={contentForm.reach} onChange={(v) => setContentForm({ ...contentForm, reach: v })} min={0} />
            </Field>
            <Field label="Likes" error={fieldErrors.likes}>
              <NumberInput value={contentForm.likes} onChange={(v) => setContentForm({ ...contentForm, likes: v })} min={0} />
            </Field>
            <Field label="Engagement (%)" error={fieldErrors.engagementRate}>
              <NumberInput
                value={contentForm.engagementRate}
                onChange={(v) => setContentForm({ ...contentForm, engagementRate: v })}
                min={0}
                max={1000}
                step={0.5}
              />
            </Field>
          </div>
        </div>
      </Drawer>

      <Drawer
        open={drawer === "import"}
        onOpenChange={(o) => !o && closeDrawer()}
        title="Import CSV"
        description="Paste the export. Rows that can't be trusted are skipped and listed, never guessed."
        width="xl"
        footer={
          <>
            <Button variant="secondary" onClick={closeDrawer}>
              Close
            </Button>
            <Button variant="primary" onClick={runImport} disabled={saving}>
              {saving ? "Importing…" : "Import"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && <Banner tone="error" title={formError} />}
          <Field label="What are you importing?" required>
            <SegmentedControl
              aria-label="What are you importing?"
              value={importForm.kind}
              onChange={(v) => setImportForm({ ...importForm, kind: v })}
              options={[
                { value: "ad_spend", label: "Ad spend (Meta export)" },
                { value: "social_metrics", label: "Monthly social metrics" },
              ]}
            />
          </Field>
          <Field
            label="CSV"
            required
            error={fieldErrors.csv}
            hint={
              importForm.kind === "ad_spend"
                ? "Columns: date, platform, campaign, amountSpent, currency, fxRate, impressions, reach, frequency, results, costPerResult, messagingConversations"
                : "Columns: period, platform, followers, newFollowers, posts, stories, reels, reach, impressions, profileVisits, avgLikes, avgComments, avgSharesSaves, engagementRate"
            }
          >
            <Textarea
              value={importForm.csv}
              onChange={(e) => setImportForm({ ...importForm, csv: e.target.value })}
              rows={8}
              placeholder="date,platform,campaign,amountSpent,currency,fxRate,results…"
            />
          </Field>
          {importResult && (
            <Banner
              tone={importResult.skipped.length > 0 ? "warning" : "success"}
              title={`Imported ${importResult.imported} row${importResult.imported === 1 ? "" : "s"}${
                importResult.skipped.length > 0 ? ` · skipped ${importResult.skipped.length}` : ""
              }`}
            >
              {importResult.skipped.length > 0 && (
                <ul className="mt-1 space-y-0.5">
                  {importResult.skipped.slice(0, 20).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                  {importResult.skipped.length > 20 && <li>…and {importResult.skipped.length - 20} more</li>}
                </ul>
              )}
            </Banner>
          )}
        </div>
      </Drawer>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <div className="p-3 sm:p-4">
        <div className="text-[10px] uppercase tracking-wider text-ink-soft">{label}</div>
        <div className="font-display text-lg sm:text-2xl">{value}</div>
      </div>
    </Card>
  );
}

export default function Page() {
  return (
    <Suspense>
      <MarketingPage />
    </Suspense>
  );
}
