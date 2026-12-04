"use client";

import { Suspense, useCallback } from "react";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { SearchInput } from "@/components/ui/search-input";
import { Pagination } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { useLoad } from "@/components/sysuser/use-load";
import { formatDate } from "@/lib/format";

interface CustomerRow {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  orderCount: number;
  lastLoginAt: string | null;
  createdAt: string;
}

const DEFAULTS = { q: "", page: "1", size: "25" };

function CustomersList() {
  const { state, set, clear, isFiltered } = useListState(DEFAULTS);
  const page = Math.max(1, Number(state.page) || 1);
  const pageSize = Number(state.size) || 25;

  const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
  if (state.q) params.set("search", state.q);
  const { data, loading, failed, reload } = useLoad<{ customers: CustomerRow[]; total: number }>(
    `/api/sysuser/customers?${params}`,
  );
  const rows = data?.customers ?? [];
  const total = data?.total ?? 0;

  useScrollRestore(!loading);
  const onSearch = useCallback((q: string) => set({ q }), [set]);

  const columns: Column<CustomerRow>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      render: (c) => <div className="font-medium">{c.name}</div>,
    },
    {
      key: "orderCount",
      header: "Orders",
      width: "90px",
      align: "center",
      mobile: "badge",
      render: (c) => (
        <Badge tone={c.orderCount > 0 ? "gold" : "muted"}>
          {c.orderCount} {c.orderCount === 1 ? "order" : "orders"}
        </Badge>
      ),
    },
    {
      key: "email",
      header: "Email",
      render: (c) => <div className="break-all font-mono text-xs">{c.email}</div>,
    },
    {
      key: "phone",
      header: "Phone",
      width: "130px",
      render: (c) => (
        <div className="font-mono text-xs">{c.phone || <span className="text-ink-soft">—</span>}</div>
      ),
    },
    {
      key: "lastLoginAt",
      header: "Last login",
      width: "130px",
      mobile: "hide",
      render: (c) =>
        c.lastLoginAt ? (
          <span className="text-sm">{formatDate(c.lastLoginAt)}</span>
        ) : (
          <span className="text-xs text-ink-soft">Never</span>
        ),
    },
    {
      key: "createdAt",
      header: "Joined",
      width: "120px",
      mobile: "hide",
      render: (c) => <span className="text-sm">{formatDate(c.createdAt)}</span>,
    },
  ];

  return (
    <div>
      <PageHeader title="Customers" description="Tap a customer to see their orders." />

      <ListToolbar
        search={<SearchInput value={state.q} onChange={onSearch} placeholder="Search by name or email" />}
        count={failed ? undefined : `${total} ${total === 1 ? "customer" : "customers"}`}
        onClear={isFiltered ? clear : null}
      />

      {failed ? (
        <ErrorState
          title="Could not load customers"
          description="The list did not load. Check your connection and try again."
          onRetry={reload}
        />
      ) : (
        <div>
          <DataTable
            label="Customers"
            columns={columns}
            rows={rows}
            rowKey={(c) => c.id}
            rowHref={(c) => `/sysuser/orders?q=${encodeURIComponent(c.email)}`}
            loading={loading}
            empty={
              state.q ? (
                <EmptyState
                  icon={<Users size={20} />}
                  title={`No customers match "${state.q}"`}
                  description="Search by name or email. Phone numbers are not searched."
                  action={
                    <Button variant="secondary" onClick={clear}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Users size={20} />}
                  title="No customers yet"
                  description="Customers who register or order on the website appear here."
                />
              )
            }
          />
          {total > 0 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={(p) => set({ page: String(p) })}
              onPageSizeChange={(s) => set({ size: String(s) })}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default function CustomersPage() {
  return (
    <Suspense>
      <CustomersList />
    </Suspense>
  );
}
