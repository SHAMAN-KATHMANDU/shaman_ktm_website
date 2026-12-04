// The details block (D-75): Material, Dimensions, Element, Care, Finish as a
// definition list. Only rows that have a value are shown.

export interface DetailRow {
  label: string;
  value: string;
}

export function ProductDetailsList({
  heading,
  rows,
}: {
  heading: string;
  rows: DetailRow[];
}) {
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="product-details-heading" className="mt-10">
      <h2 id="product-details-heading" className="label-eyebrow mb-4">
        {heading}
      </h2>
      <dl className="divide-y divide-line border-y border-line">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 py-3 text-small md:grid-cols-[9rem_minmax(0,1fr)]">
            <dt className="text-mute">{r.label}</dt>
            <dd className="whitespace-pre-line text-ink">{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
