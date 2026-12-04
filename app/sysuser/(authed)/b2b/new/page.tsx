"use client";

import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { AccountFields, useAccountForm } from "../account-form";

// A new trade account has too many fields for a drawer: its own page, in
// sections, with the sticky save bar (which also owns Cmd+S).
export default function NewAccountPage() {
  const router = useRouter();
  const toast = useToast();
  const form = useAccountForm();
  useUnsavedGuard(form.dirty);

  const save = async () => {
    const id = await form.save();
    if (id === null) return;
    toast.success(`${form.f.companyName.trim()} added to Wholesale`);
    router.push(`/sysuser/b2b/${id}`);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        back={{ href: "/sysuser/b2b", label: "Wholesale" }}
        title="New trade account"
        description="Only the company name is required."
      />
      <AccountFields form={form} autoFocus />
      <div className="mt-6">
        <StickySaveBar visible={form.dirty} saving={form.saving} onSave={save} onDiscard={async () => {
            const ok = await confirm({ title: "Discard this new account?", confirmLabel: "Discard", cancelLabel: "Keep editing", variant: "danger" });
            if (ok) router.push("/sysuser/b2b");
          }} />
      </div>
    </div>
  );
}
