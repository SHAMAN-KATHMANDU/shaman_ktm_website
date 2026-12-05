"use client";

// Edit a trade account in a drawer; the list is still behind it. Mounted only
// while open, so the form starts fresh from `account` every time.

import { Button } from "@/components/ui/button";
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

  const save = async () => {
    if ((await form.save()) === null) return;
    toast.success("Account updated");
    onSaved();
  };

  return (
    <Drawer
      open
      dirty={form.dirty}
      discardTitle={`Discard your changes to ${account.companyName}?`}
      onOpenChange={(o) => !o && onClose()}
      title={`Edit ${account.companyName}`}
      description="Status, tier, owner, contact and PAN."
      width="xl"
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save} loading={form.saving}>
            Save changes
          </Button>
        </>
      )}
    >
      <AccountFields form={form} />
    </Drawer>
  );
}
