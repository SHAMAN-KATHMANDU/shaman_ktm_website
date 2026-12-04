"use client";

// Edit a trade account in a drawer; the list is still behind it. Mounted only
// while open, so the form starts fresh from `account` every time.

import { Button } from "@/components/ui/button";
import { confirm } from "@/components/ui/confirm";
import { Drawer } from "@/components/ui/drawer";
import { useToast } from "@/components/ui/toast";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { AccountFields, useAccountForm, type AccountValues } from "./account-form";

export function AccountDrawer({
  account,
  onClose,
  onSaved,
}: {
  account: AccountValues;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const form = useAccountForm(account);
  useUnsavedGuard(form.dirty);

  const close = async () => {
    if (form.dirty) {
      const ok = await confirm({
        title: `Discard your changes to ${account.companyName}?`,
        confirmLabel: "Discard",
        cancelLabel: "Keep editing",
        variant: "danger",
      });
      if (!ok) return;
    }
    onClose();
  };

  const save = async () => {
    if ((await form.save()) === null) return;
    toast.success("Account updated");
    onSaved();
  };

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && close()}
      title={`Edit ${account.companyName}`}
      description="Status, tier, owner, contact and PAN."
      width="xl"
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save} loading={form.saving}>
            Save changes
          </Button>
        </>
      }
    >
      <AccountFields form={form} />
    </Drawer>
  );
}
