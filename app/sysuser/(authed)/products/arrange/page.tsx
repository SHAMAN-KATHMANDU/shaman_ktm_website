// Arranging writes the shop order, which is editor and above on the API too.
import { RoleGate } from "@/components/sysuser/role-gate";
import ArrangeClient from "./arrange-client";

export default function ArrangeProductsPage() {
  return (
    <RoleGate min="editor" title="Products">
      <ArrangeClient />
    </RoleGate>
  );
}
