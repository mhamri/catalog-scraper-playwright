import { z } from "zod";

export const BookRecordSchema = z.object({
  title: z.string().trim().min(1),
  price: z.number().positive(),
  currency: z.string().regex(/^[A-Z]{3}$/, "expected an ISO 4217 currency code"),
  availableCount: z.number().int().nonnegative(),
  rating: z.number().int().min(1).max(5),
  upc: z.string().regex(/^[0-9a-f]{16}$/, "expected 16 lowercase hex characters"),
  category: z.string().trim().min(1),
  productUrl: z.url({ protocol: /^https?$/ }),
  imageUrl: z.url({ protocol: /^https?$/ }),
});

export type BookRecord = z.infer<typeof BookRecordSchema>;

export type BookCandidate = { [Field in keyof BookRecord]: BookRecord[Field] | null };

export const BOOK_RECORD_FIELDS = BookRecordSchema.keyof().options;

export type ValidationResult =
  | { ok: true; record: BookRecord }
  | { ok: false; reason: string };

export function validateBookCandidate(candidate: BookCandidate): ValidationResult {
  const result = BookRecordSchema.safeParse(candidate);
  if (result.success) {
    return { ok: true, record: result.data };
  }
  const reason = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  return { ok: false, reason: `invalid record (${reason})` };
}
