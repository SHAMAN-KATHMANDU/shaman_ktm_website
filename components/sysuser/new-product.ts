import { prompt } from "@/components/ui/prompt";
import { slugifyLite } from "@/components/ui/slug-input";

/**
 * Ask for a name, create the draft and return its id (null if cancelled or it
 * failed). Used by the product list and by "Add another product" in the editor.
 */
export async function createProductDraft(
  onError: (title: string, description?: string) => void,
): Promise<string | null> {
  // The prompt hands focus back to its opener when it closes; Enter in the name
  // box would then press that button again and open a second prompt.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  const name = await prompt({
    title: "New product",
    label: "Name",
    placeholder: "e.g. Singing Bowl",
    confirmLabel: "Create",
    validate: (v) => (v.trim() ? null : "Name is required"),
  });
  if (!name?.trim()) return null;
  const res = await fetch("/api/sysuser/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      slug: slugifyLite(name),
      name: name.trim(),
      description: "",
      price: 0,
      currency: "NPR",
      tags: [],
      images: [],
      variations: [],
      status: "draft",
    }),
  });
  if (!res.ok) {
    const j = (await res.json().catch(() => null)) as { message?: string } | null;
    onError("Could not create the product", j?.message ?? "Try again.");
    return null;
  }
  const j = (await res.json()) as { product: { id: string } };
  return j.product.id;
}
