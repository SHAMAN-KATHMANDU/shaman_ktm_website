"use client";

// Export to Excel: a rare action, opened from the list's "More" menu. The
// dialog starts from what the list is showing (search, status, category), so
// "export what I see" works, and lets the admin narrow further (element,
// featured, new releases, photos). The download is a plain navigation to
// /api/sysuser/products/export?<filters> (see that route and
// lib/cms/product-export.ts).

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select, type SelectOption } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/toast";

interface CategoryRow {
  id: string;
  name: string;
  _count?: { products: number };
}
interface ElementRow {
  slug: string;
  name?: string | null;
}

export function ProductExportDialog({
  open,
  onOpenChange,
  search,
  status: listStatus = "all",
  categoryId: listCategory = "all",
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  /** The list's current search, status and category: the export starts from them. */
  search?: string;
  status?: string;
  categoryId?: string;
}) {
  const toast = useToast();
  const [status, setStatus] = useState(listStatus);
  const [categoryId, setCategoryId] = useState(listCategory);
  const [element, setElement] = useState("all");
  const [featured, setFeatured] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [photos, setPhotos] = useState(true);

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [elements, setElements] = useState<ElementRow[]>([]);
  const [metaLoaded, setMetaLoaded] = useState(false);

  // Each time it opens, start from the list's filters.
  useEffect(() => {
    if (!open) return;
     
    setStatus(listStatus);
    setCategoryId(listCategory);
     
  }, [open, listStatus, listCategory]);

  // Load categories and elements once, the first time it opens.
  useEffect(() => {
    if (!open || metaLoaded) return;
    (async () => {
      try {
        const [c, e] = await Promise.all([
          fetch("/api/sysuser/categories").then((r) => r.json()),
          fetch("/api/sysuser/elements").then((r) => r.json()),
        ]);
        setCategories(c.categories ?? []);
        setElements(e.elements ?? []);
      } catch {
        // Non-fatal: the export still works with "All" selections.
      } finally {
        setMetaLoaded(true);
      }
    })();
  }, [open, metaLoaded]);

  const categoryOptions: SelectOption[] = [
    { value: "all", label: "All categories" },
    ...categories.map((c) => ({
      value: c.id,
      label: c._count ? `${c.name} (${c._count.products})` : c.name,
    })),
  ];
  const elementOptions: SelectOption[] = [
    { value: "all", label: "All elements" },
    ...elements.map((e) => ({ value: e.slug, label: e.name || e.slug })),
  ];

  const download = () => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (status !== "all") params.set("status", status);
    if (categoryId !== "all") params.set("categoryId", categoryId);
    if (element !== "all") params.set("element", element);
    if (featured) params.set("featured", "1");
    if (isNew) params.set("isNew", "1");
    if (!photos) params.set("photos", "0");
    const qs = params.toString();
    toast.success("Preparing export…", "Your download will start shortly.");
    onOpenChange(false);
    window.location.href = `/api/sysuser/products/export${qs ? `?${qs}` : ""}`;
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Export to Excel"
      description="Starts from what the list is showing. Narrow it further if you like."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button icon={<Download size={12} />} onClick={download}>
            Download Excel
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Status">
          <SegmentedControl
            aria-label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All" },
              { value: "published", label: "Published" },
              { value: "draft", label: "Draft" },
              { value: "archived", label: "Archived" },
            ]}
          />
        </Field>
        <Field label="Category">
          <Select
            value={categoryId}
            onChange={setCategoryId}
            options={categoryOptions}
            placeholder={metaLoaded ? "All categories" : "Loading…"}
          />
        </Field>
        <Field label="Element">
          <Select
            value={element}
            onChange={setElement}
            options={elementOptions}
            placeholder={metaLoaded ? "All elements" : "Loading…"}
          />
        </Field>
        <div className="space-y-2">
          <Checkbox checked={featured} onChange={setFeatured} label="Featured only" />
          <Checkbox checked={isNew} onChange={setIsNew} label="New releases only" />
        </div>
        <div className="border-t border-line pt-3">
          <Checkbox
            checked={photos}
            onChange={setPhotos}
            label="Include product photos"
            description={
              photos
                ? "Embeds each product's photo. Slower on large catalogs."
                : "Data only: downloads instantly, even for thousands of products."
            }
          />
        </div>
        {search ? (
          <div data-panel className="border border-line bg-surface px-2 py-1.5 text-xs text-ink-soft">
            Also filtering by search: “{search}”
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
