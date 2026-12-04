"use client";

import { GripVertical, Plus, Trash2 } from "lucide-react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { FieldGrid } from "@/components/ui/section";
import { Field, TextInput } from "@/components/ui/field";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { LinkDestinationPicker } from "@/components/sysuser/link-destination-picker";

export interface NavLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface FooterColumn {
  heading: string;
  links: NavLink[];
}

export interface SocialLink {
  key: string;
  label: string;
  href: string;
}

export interface NavConfig {
  logoHref: string;
  heroPrimaryCta: NavLink;
  heroSecondaryCta: NavLink;
  heroScrollHref: string;
  newReleasesAllCta: NavLink;
  servicesAllCta: NavLink;
  storiesAllCta: NavLink;
  headerLinks: NavLink[];
  headerLoginLabel: string;
  headerLoginHref: string;
  headerSearchHref: string;
  headerWishlistHref: string;
  footerColumns: FooterColumn[];
  footerLegalLinks: NavLink[];
  footerQuote: string;
  footerSocials: SocialLink[];
  ctaProductEnquireLabel: string;
  ctaWhatsappFloatLabel: string;
  ctaNewsletterButtonLabel: string;
}

export const DEFAULT_NAV: NavConfig = {
  logoHref: "/",
  heroPrimaryCta: { label: "Explore Natural Products", href: "/products" },
  heroSecondaryCta: { label: "Book Energy Sessions", href: "/energy" },
  heroScrollHref: "/stories",
  newReleasesAllCta: { label: "View All Products", href: "/products" },
  servicesAllCta: { label: "Explore All Services", href: "/energy" },
  storiesAllCta: { label: "View All Stories", href: "/stories" },
  headerLinks: [
    { label: "Home", href: "/" },
    { label: "Natural Products", href: "/products" },
    { label: "Energy Sessions", href: "/energy" },
    { label: "Shaman Stories", href: "/stories" },
  ],
  headerLoginLabel: "Login",
  headerLoginHref: "/account/login",
  headerSearchHref: "/search",
  headerWishlistHref: "/account/wishlist",
  footerColumns: [
    {
      heading: "Explore",
      links: [
        { label: "Natural Products", href: "/products" },
        { label: "Energy Sessions", href: "/energy" },
        { label: "Shaman Stories", href: "/stories" },
        { label: "Bundles", href: "/bundles" },
      ],
    },
    {
      heading: "Support",
      links: [
        { label: "About", href: "/pages/about" },
        { label: "FAQ", href: "/pages/faq" },
        { label: "Contact", href: "mailto:shamankathmandu@gmail.com", external: true },
      ],
    },
  ],
  footerLegalLinks: [
    { label: "Privacy", href: "/pages/privacy" },
    { label: "Terms", href: "/pages/terms" },
  ],
  footerQuote: "Nature does not carry a passport. Neither do we.",
  footerSocials: [
    { key: "instagram", label: "Instagram", href: "" },
    { key: "tiktok", label: "TikTok", href: "" },
    { key: "facebook", label: "Facebook", href: "" },
    { key: "youtube", label: "YouTube", href: "" },
    { key: "whatsapp", label: "WhatsApp", href: "" },
  ],
  ctaProductEnquireLabel: "Enquire on WhatsApp",
  ctaWhatsappFloatLabel: "Enquire",
  ctaNewsletterButtonLabel: "Subscribe",
};

const SOCIAL_KEYS = [
  "instagram",
  "tiktok",
  "facebook",
  "youtube",
  "whatsapp",
] as const;

interface Props {
  nav: NavConfig;
  onChange: (next: NavConfig) => void;
}

export function NavEditor({ nav, onChange }: Props) {
  const setCta = (key: keyof NavConfig, link: NavLink) =>
    onChange({ ...nav, [key]: link } as NavConfig);

  return (
    <div className="space-y-6">
      <Card
        title="Logo link"
        description="Where the header & footer logo points to."
      >
        <Field label="Logo destination">
          <HrefPicker
            href={nav.logoHref}
            onChange={(href) => onChange({ ...nav, logoHref: href })}
          />
        </Field>
      </Card>

      <Card
        title="Hero buttons"
        description="The two buttons at the top of the homepage."
      >
        <FieldGrid cols={2}>
          <CtaPair
            label="Primary CTA"
            link={nav.heroPrimaryCta}
            onChange={(l) => setCta("heroPrimaryCta", l)}
          />
          <CtaPair
            label="Secondary CTA"
            link={nav.heroSecondaryCta}
            onChange={(l) => setCta("heroSecondaryCta", l)}
          />
        </FieldGrid>
      </Card>

      <Card
        title="Section ‘View all’ buttons"
        description="The CTA shown at the bottom of each homepage section."
      >
        <FieldGrid cols={1}>
          <CtaPair
            label="New releases"
            link={nav.newReleasesAllCta}
            onChange={(l) => setCta("newReleasesAllCta", l)}
          />
          <CtaPair
            label="Services preview"
            link={nav.servicesAllCta}
            onChange={(l) => setCta("servicesAllCta", l)}
          />
          <CtaPair
            label="Featured story"
            link={nav.storiesAllCta}
            onChange={(l) => setCta("storiesAllCta", l)}
          />
        </FieldGrid>
      </Card>

      <Card
        title="Header navigation (not in use)"
        description="Not used on the storefront since the rebuild (WP-02): the menu and footer links are fixed in code (lib/site-nav.ts). Edits here are kept but change nothing."
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<Plus size={12} />}
            disabled
            onClick={() =>
              onChange({
                ...nav,
                headerLinks: [
                  ...nav.headerLinks,
                  { label: "New link", href: "" },
                ],
              })
            }
          >
            Add link
          </Button>
        }
      >
        <div inert className="opacity-50">
          <SortableLinkList
            idPrefix="hdr"
            links={nav.headerLinks}
            onChange={(next) => onChange({ ...nav, headerLinks: next })}
            emptyMessage="No header links yet — add one to populate the top nav."
          />
        </div>
      </Card>

      <Card
        title="Header right-side actions"
        description="Clear a destination to hide that icon. Clear the login label or destination to hide the login link."
      >
        <FieldGrid cols={2}>
          <Field label="Login label">
            <TextInput
              value={nav.headerLoginLabel}
              onChange={(e) =>
                onChange({ ...nav, headerLoginLabel: e.target.value })
              }
            />
          </Field>
          <Field label="Login destination">
            <HrefPicker
              href={nav.headerLoginHref}
              onChange={(href) => onChange({ ...nav, headerLoginHref: href })}
              clearable
            />
          </Field>
          <Field label="Search destination">
            <HrefPicker
              href={nav.headerSearchHref}
              onChange={(href) => onChange({ ...nav, headerSearchHref: href })}
              clearable
            />
          </Field>
          <Field label="Wishlist / account destination">
            <HrefPicker
              href={nav.headerWishlistHref}
              onChange={(href) =>
                onChange({ ...nav, headerWishlistHref: href })
              }
              clearable
            />
          </Field>
        </FieldGrid>
      </Card>

      <Card
        title="Footer columns (not in use)"
        description="Not used on the storefront since the rebuild (WP-02): the menu and footer links are fixed in code (lib/site-nav.ts). Edits here are kept but change nothing."
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<Plus size={12} />}
            onClick={() =>
              onChange({
                ...nav,
                footerColumns: [
                  ...nav.footerColumns,
                  { heading: "New column", links: [] },
                ],
              })
            }
            disabled
          >
            Add column
          </Button>
        }
      >
        <div inert className="opacity-50">
          <SortableColumnList nav={nav} onChange={onChange} />
        </div>
      </Card>

      <Card title="Footer bottom row">
        <Field label="Italic quote (above legal row)">
          <TextInput
            value={nav.footerQuote}
            onChange={(e) =>
              onChange({ ...nav, footerQuote: e.target.value })
            }
          />
        </Field>
        <div inert className="mt-4 opacity-50">
          <Field label="Legal links (not in use: fixed in code since WP-02)">
            <SortableLinkList
              idPrefix="legal"
              links={nav.footerLegalLinks}
              onChange={(next) =>
                onChange({ ...nav, footerLegalLinks: next })
              }
              emptyMessage="No legal links yet."
            />
            <div className="mt-2">
              <Button
                size="sm"
                variant="secondary"
                icon={<Plus size={12} />}
                onClick={() =>
                  onChange({
                    ...nav,
                    footerLegalLinks: [
                      ...nav.footerLegalLinks,
                      { label: "New", href: "" },
                    ],
                  })
                }
              >
                Add legal link
              </Button>
            </div>
          </Field>
        </div>
      </Card>

      <Card
        title="Social links"
        description="Paste each profile link, or empty it to show the shop's default profile for that icon."
      >
        <div className="space-y-2">
          {SOCIAL_KEYS.map((key) => {
            const existing = nav.footerSocials.find((s) => s.key === key) ?? {
              key,
              label: key,
              href: "",
            };
            return (
              <div
                key={key}
                data-panel className="flex min-w-0 items-center gap-3 border border-line bg-bone p-2"
              >
                <span className="w-20 text-xs text-ink-soft">
                  {key}
                </span>
                <div className="min-w-0 flex-1">
                  <TextInput
                    type="url"
                    inputMode="url"
                    aria-label={`${key} profile link`}
                    placeholder="https://…"
                    value={existing.href}
                    onChange={(e) => {
                      const href = e.target.value;
                      // Edit in place: the footer draws icons in array order.
                      onChange({
                        ...nav,
                        footerSocials: nav.footerSocials.some((s) => s.key === key)
                          ? nav.footerSocials.map((s) => (s.key === key ? { ...s, href } : s))
                          : [...nav.footerSocials, { ...existing, href }],
                      });
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Reusable button labels">
        <FieldGrid cols={2}>
          <Field label="Product enquire CTA">
            <TextInput
              value={nav.ctaProductEnquireLabel}
              onChange={(e) =>
                onChange({ ...nav, ctaProductEnquireLabel: e.target.value })
              }
            />
          </Field>
          <Field label="WhatsApp float button">
            <TextInput
              value={nav.ctaWhatsappFloatLabel}
              onChange={(e) =>
                onChange({ ...nav, ctaWhatsappFloatLabel: e.target.value })
              }
            />
          </Field>
        </FieldGrid>
      </Card>

      <Accordion defaultOpenKey={null}>
        <AccordionItem
          itemKey="unused"
          title="Not used on the website yet"
          subtitle="Saved, but the website does not show these yet."
        >
          <FieldGrid cols={2}>
            <Field label="Scroll-down link destination" hint="Saved, but the website does not show this yet.">
              <HrefPicker
                href={nav.heroScrollHref}
                onChange={(href) => onChange({ ...nav, heroScrollHref: href })}
              />
            </Field>
          <Field label="Newsletter subscribe button" hint="Saved, but the website does not show this yet.">
            <TextInput
              value={nav.ctaNewsletterButtonLabel}
              onChange={(e) =>
                onChange({ ...nav, ctaNewsletterButtonLabel: e.target.value })
              }
            />
          </Field>
          </FieldGrid>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

function useDndSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
}

function SortableLinkList({
  idPrefix,
  links,
  onChange,
  emptyMessage,
}: {
  idPrefix: string;
  links: NavLink[];
  onChange: (next: NavLink[]) => void;
  emptyMessage: string;
}) {
  const sensors = useDndSensors();
  const ids = links.map((_, i) => `${idPrefix}-${i}`);

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    onChange(arrayMove(links, from, to));
  };

  if (links.length === 0) {
    return (
      <div className="border border-dashed border-line p-4 text-center text-xs text-ink-soft">
        {emptyMessage}
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="space-y-1.5">
          {links.map((l, i) => (
            <SortableLinkRow
              key={ids[i]}
              id={ids[i]}
              link={l}
              onChange={(next) => {
                const arr = [...links];
                arr[i] = next;
                onChange(arr);
              }}
              onRemove={() =>
                onChange(links.filter((_, idx) => idx !== i))
              }
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function SortableLinkRow({
  id,
  link,
  onChange,
  onRemove,
}: {
  id: string;
  link: NavLink;
  onChange: (next: NavLink) => void;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  } as const;

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-panel className="grid grid-cols-[minmax(0,1fr)] items-center gap-2 border border-line bg-bone p-2 md:grid-cols-[auto_1fr_2fr_auto_auto]"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="flex h-8 w-8 cursor-grab touch-none items-center justify-center text-ink-soft hover:bg-cream hover:text-ink active:cursor-grabbing pointer-coarse:h-11 pointer-coarse:w-11"
        aria-label="Drag to reorder"
        title="Drag to reorder"
      >
        <GripVertical size={14} />
      </button>
      <TextInput
        value={link.label}
        placeholder="Label"
        onChange={(e) => onChange({ ...link, label: e.target.value })}
      />
      <LinkDestinationPicker
        value={link}
        onChange={(next) => onChange({ ...link, ...next })}
      />
      <Checkbox
        checked={!!link.external}
        onChange={(v) => onChange({ ...link, external: v || undefined })}
        label="New tab"
      />
      <div className="flex justify-end gap-1">
        <IconButton icon={<Trash2 size={14} />} label="Remove link" tone="danger" onClick={onRemove} />
      </div>
    </div>
  );
}

function SortableColumnList({
  nav,
  onChange,
}: {
  nav: NavConfig;
  onChange: (next: NavConfig) => void;
}) {
  const sensors = useDndSensors();
  const ids = nav.footerColumns.map((_, i) => `col-${i}`);

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    onChange({ ...nav, footerColumns: arrayMove(nav.footerColumns, from, to) });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="space-y-4">
          {nav.footerColumns.map((col, ci) => (
            <SortableColumn
              key={ids[ci]}
              id={ids[ci]}
              column={col}
              columnIndex={ci}
              onChangeColumn={(next) => {
                const cols = [...nav.footerColumns];
                cols[ci] = next;
                onChange({ ...nav, footerColumns: cols });
              }}
              onRemove={() =>
                onChange({
                  ...nav,
                  footerColumns: nav.footerColumns.filter(
                    (_, idx) => idx !== ci,
                  ),
                })
              }
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function SortableColumn({
  id,
  column,
  columnIndex,
  onChangeColumn,
  onRemove,
}: {
  id: string;
  column: FooterColumn;
  columnIndex: number;
  onChangeColumn: (next: FooterColumn) => void;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  } as const;

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-panel className="border border-line bg-bone p-3"
    >
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="flex h-8 w-8 cursor-grab touch-none items-center justify-center text-ink-soft hover:bg-cream hover:text-ink active:cursor-grabbing pointer-coarse:h-11 pointer-coarse:w-11"
          aria-label="Drag column to reorder"
          title="Drag column to reorder"
        >
          <GripVertical size={14} />
        </button>
        <Field label="Heading" className="flex-1">
          <TextInput
            value={column.heading}
            onChange={(e) =>
              onChangeColumn({ ...column, heading: e.target.value })
            }
          />
        </Field>
        <IconButton icon={<Trash2 size={14} />} label="Remove column" tone="danger" onClick={onRemove} />
      </div>
      <SortableLinkList
        idPrefix={`col-${columnIndex}-link`}
        links={column.links}
        onChange={(next) => onChangeColumn({ ...column, links: next })}
        emptyMessage="No links in this column yet."
      />
      <div className="mt-2">
        <Button
          size="sm"
          variant="secondary"
          icon={<Plus size={12} />}
          onClick={() =>
            onChangeColumn({
              ...column,
              links: [...column.links, { label: "New link", href: "" }],
            })
          }
        >
          Add link
        </Button>
      </div>
    </div>
  );
}

function HrefPicker({
  href,
  onChange,
  defaultKind,
  placeholder,
  clearable,
}: {
  href: string;
  onChange: (next: string) => void;
  defaultKind?: string;
  placeholder?: string;
  clearable?: boolean;
}) {
  return (
    <LinkDestinationPicker
      value={{ label: "", href, external: false }}
      onChange={(next) => onChange(next.href)}
      onClear={clearable ? () => onChange("") : undefined}
      defaultKind={defaultKind}
      hideLabel
      hideExternal
      triggerLabel={placeholder ? "Set…" : "Change…"}
    />
  );
}

function CtaPair({
  label,
  link,
  onChange,
}: {
  label: string;
  link: NavLink;
  onChange: (next: NavLink) => void;
}) {
  return (
    <div data-panel className="border border-line bg-bone p-3">
      <div className="mb-2 text-xs text-ink-soft">
        {label}
      </div>
      <FieldGrid cols={2}>
        <Field label="Button label">
          <TextInput
            value={link.label}
            onChange={(e) => onChange({ ...link, label: e.target.value })}
          />
        </Field>
        <Field label="Destination">
          <LinkDestinationPicker
            value={link}
            onChange={(next) => onChange({ ...link, ...next })}
          />
        </Field>
      </FieldGrid>
      <div className="mt-2">
        <Checkbox
          checked={!!link.external}
          onChange={(v) => onChange({ ...link, external: v || undefined })}
          label="Opens in a new tab"
        />
      </div>
    </div>
  );
}
