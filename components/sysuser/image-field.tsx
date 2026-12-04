"use client";

import { X } from "lucide-react";
import { TextInput } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { ImageUploader } from "@/components/sysuser/image-uploader";

// One image job: preview of what is set, upload or pick from the library,
// paste a URL, and remove. Replaces "URL box + bare drop zone" pairs.
export function ImageField({
  value,
  onChange,
  accept,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  previewClass = "h-20 w-auto max-w-full",
}: {
  /** Set by <Field> so the label points at the URL box. */
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  value: string;
  onChange: (next: string) => void;
  accept?: string;
  previewClass?: string;
}) {
  return (
    <div className="space-y-2">
      {value && (
        <div className="flex items-start gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className={`${previewClass} border border-line bg-bone object-contain p-1`} />
          <IconButton icon={<X size={14} />} label="Remove image" onClick={() => onChange("")} />
        </div>
      )}
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1 basis-48">
          <TextInput
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            type="url"
            inputMode="url"
            placeholder="Paste an image URL, or upload"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
        <ImageUploader accept={accept} label={value ? "Replace" : "Upload"} onUploaded={onChange} />
      </div>
    </div>
  );
}
