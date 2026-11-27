"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ImagePlus, X } from "lucide-react";
import { supabase, SUPABASE_SETUP_MESSAGE } from "@/lib/supabase";
import { CATEGORY_NAMES } from "@/lib/categories";
import { EMAIL_RE, formatPrice } from "@/lib/format";
import { looksLikeImage, MAX_PICK_BYTES, uploadPhoto } from "@/lib/photo";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";

type Errors = Partial<Record<"photo" | "title" | "price" | "category" | "description" | "email" | "location", string>>;

function parsePrice(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, "");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function CreateListingForm() {
  const router = useRouter();
  const ids = useId();
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("Palo Alto, CA");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pickFile(f: File | undefined) {
    if (fileInput.current) fileInput.current.value = "";
    if (!f) return;
    if (!looksLikeImage(f)) return setErrors((e) => ({ ...e, photo: "Choose a JPG, PNG, GIF or WebP photo." }));
    if (f.size > MAX_PICK_BYTES) return setErrors((e) => ({ ...e, photo: "Choose a photo under 30 MB." }));
    setErrors((e) => ({ ...e, photo: undefined }));
    setFile(f);
  }

  function validate(): Errors {
    const e: Errors = {};
    if (!file) e.photo = "Add a photo of your item.";
    if (!title.trim()) e.title = "Enter a title.";
    if (price.trim() === "") e.price = "Enter a price. Use 0 if it’s free.";
    else if (parsePrice(price) === null) e.price = "Enter a price like 25 or 25.50.";
    if (!category) e.category = "Choose a category.";
    if (!description.trim()) e.description = "Describe your item.";
    if (!email.trim()) e.email = "Enter your email so buyers can reach you.";
    else if (!EMAIL_RE.test(email.trim())) e.email = "Enter a valid email, like name@example.com.";
    if (!location.trim()) e.location = "Enter a location.";
    return e;
  }

  async function publish(ev: React.FormEvent) {
    ev.preventDefault();
    if (status) return;
    const e = validate();
    setErrors(e);
    setFormError(null);
    if (Object.keys(e).length) {
      const first = (["photo", "title", "price", "category", "description", "email", "location"] as const).find((k) => e[k]);
      document.getElementById(`${ids}-${first}`)?.focus();
      return;
    }
    if (!supabase || !file) return;

    try {
      setStatus("Uploading photo…");
      const imageUrl = await uploadPhoto(file);

      setStatus("Publishing…");
      const id = crypto.randomUUID();
      const { error } = await supabase.from("listings").insert({
        id,
        title: title.trim(),
        description: description.trim(),
        price: parsePrice(price),
        category,
        seller_email: email.trim().toLowerCase(),
        image_url: imageUrl,
        location: location.trim(),
      });
      if (error) throw new Error(`Your listing wasn’t saved. Supabase said: ${error.message}`);
      router.push(`/listing/${id}?created=1`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
      setStatus(null);
    }
  }

  const parsed = parsePrice(price);
  const busy = status !== null;

  return (
    <div className="lg:flex lg:h-[calc(100vh-3.5rem)]">
      <form
        onSubmit={publish}
        noValidate
        className="mx-auto flex max-w-xl flex-col bg-surface shadow-fb lg:mx-0 lg:w-[400px] lg:max-w-none lg:shrink-0"
      >
        <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4 pt-4">
          <div className="flex items-center justify-between">
            <h1 className="text-[24px] font-bold">Item for sale</h1>
            <Button asChild variant="secondary" size="icon" className="rounded-full">
              <Link href="/" aria-label="Cancel and go back to Marketplace">
                <X aria-hidden />
              </Link>
            </Button>
          </div>

          {!supabase ? <Notice title="Marketplace isn’t connected to Supabase yet">{SUPABASE_SETUP_MESSAGE}</Notice> : null}

          {/* Photo */}
          <div>
            {preview ? (
              <div className="relative overflow-hidden rounded-lg bg-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Your listing photo" className="max-h-72 w-full object-contain" />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  onClick={() => setFile(null)}
                  disabled={busy}
                  aria-label="Remove photo"
                  className="absolute right-2 top-2 rounded-full bg-surface/90 shadow-fb"
                >
                  <X aria-hidden />
                </Button>
              </div>
            ) : (
              <button
                type="button"
                id={`${ids}-photo`}
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pickFile(e.dataTransfer.files?.[0]);
                }}
                aria-describedby={errors.photo ? `${ids}-photo-error` : undefined}
                className={cn(
                  "flex w-full flex-col items-center justify-center gap-1 rounded-lg border py-8 transition-colors hover:bg-surface-hover",
                  errors.photo ? "border-error" : "border-divider",
                  dragging && "border-fb-blue bg-fb-tint"
                )}
              >
                <span className="grid size-10 place-items-center rounded-full bg-control">
                  <ImagePlus className="size-5" aria-hidden />
                </span>
                <span className="font-semibold">Add photo</span>
                <span className="text-[13px] text-ink-2">or drag and drop</span>
              </button>
            )}
            {errors.photo ? (
              <p id={`${ids}-photo-error`} className="mt-1 text-[13px] text-error">
                {errors.photo}
              </p>
            ) : null}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
          </div>

          <h2 className="pt-1 text-[17px] font-semibold">Required</h2>

          <Field label="Title" htmlFor={`${ids}-title`} error={errors.title}>
            <Input
              id={`${ids}-title`}
              value={title}
              maxLength={100}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? `${ids}-title-error` : undefined}
              disabled={busy}
            />
          </Field>

          <Field label="Price" htmlFor={`${ids}-price`} error={errors.price} hint="Use 0 to list it as free.">
            <div className="flex items-center gap-0.5">
              <span className="text-ink-2">$</span>
              <Input
                id={`${ids}-price`}
                value={price}
                inputMode="decimal"
                onChange={(e) => setPrice(e.target.value)}
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? `${ids}-price-error` : undefined}
                disabled={busy}
              />
            </div>
          </Field>

          <Field label="Category" htmlFor={`${ids}-category`} error={errors.category}>
            <NativeSelect
              id={`${ids}-category`}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? `${ids}-category-error` : undefined}
              disabled={busy}
            >
              <option value="" disabled>
                Choose a category
              </option>
              {CATEGORY_NAMES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Field label="Description" htmlFor={`${ids}-description`} error={errors.description}
            hint="Condition, size, pickup times…">
            <Textarea
              id={`${ids}-description`}
              value={description}
              rows={4}
              maxLength={2000}
              onChange={(e) => setDescription(e.target.value)}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? `${ids}-description-error` : undefined}
              disabled={busy}
            />
          </Field>

          <Field
            label="Your email"
            htmlFor={`${ids}-email`}
            error={errors.email}
            hint="Buyers’ messages are sent here. It isn’t shown on your listing."
          >
            <Input
              id={`${ids}-email`}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${ids}-email-error` : undefined}
              disabled={busy}
            />
          </Field>

          <h2 className="pt-1 text-[17px] font-semibold">More details</h2>


          <Field label="Location" htmlFor={`${ids}-location`} error={errors.location}>
            <Input
              id={`${ids}-location`}
              value={location}
              maxLength={100}
              onChange={(e) => setLocation(e.target.value)}
              aria-invalid={Boolean(errors.location)}
              aria-describedby={errors.location ? `${ids}-location-error` : undefined}
              disabled={busy}
            />
          </Field>

          {formError ? <Notice title="Your listing wasn’t published">{formError}</Notice> : null}
        </div>

        <div className="sticky bottom-0 border-t border-divider bg-surface p-4">
          <Button type="submit" size="lg" className="w-full" disabled={busy || !supabase}>
            {status ?? "Publish"}
          </Button>
        </div>
      </form>

      {/* Live preview, like Facebook's create screen (desktop only) */}
      <section aria-label="Preview" className="hidden min-w-0 flex-1 p-6 lg:flex lg:flex-col">
        <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-surface p-4 shadow-fb">
          <h2 className="mb-3 text-[17px] font-semibold">Preview</h2>
          <div className="grid min-h-0 flex-1 grid-cols-[3fr_2fr] overflow-hidden rounded-lg border border-divider">
            <div className="grid place-items-center bg-media">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="max-h-full max-w-full object-contain" />
              ) : (
                <div className="px-8 text-center text-ink-2">
                  <p className="text-[20px] font-semibold">Your listing preview</p>
                  <p className="mt-1">As you create your listing, you can preview how it will appear to others.</p>
                </div>
              )}
            </div>
            <div className="min-w-0 space-y-1 overflow-y-auto p-4">
              <p className={cn("text-[24px] font-bold leading-tight break-words", !title && "text-ink-2")}>
                {title || "Title"}
              </p>
              <p className={cn("text-[17px]", parsed === null && "text-ink-2")}>
                {parsed === null ? "Price" : formatPrice(parsed)}
              </p>
              <p className="text-[13px] text-ink-2">Listed just now in {location || "Palo Alto, CA"}</p>
              <hr className="!my-3 border-divider" />
              <p className="text-[17px] font-semibold">Details</p>
              {category ? <p className="text-[15px] text-ink-2">Category: {category}</p> : null}
              <p className={cn("whitespace-pre-wrap break-words", !description && "text-ink-2")}>
                {description || "Description will appear here."}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
