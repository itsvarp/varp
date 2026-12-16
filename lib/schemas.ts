import { z } from "zod";

/**
 * Schema for blog post metadata validation
 */
export const blogMetadataSchema = z.object({
  title: z.string().min(1, "Title is required"),
  publishedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format. Expected YYYY-MM-DD"),
  modifiedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format. Expected YYYY-MM-DD")
    .optional(),
  summary: z.string().min(1, "Summary is required"),
  keywords: z
    .union([
      z.array(z.string()),
      z.string().transform((val) => {
        return val
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean);
      }),
    ])
    .optional()
    .default([]),
  image: z.string().optional(),
  lang: z.enum(["en", "tr"]).optional(),
});

/**
 * Validates blog metadata against the schema
 * @param metadata - Metadata object to validate
 * @returns Validated metadata or throws error
 */
export function validateBlogMetadata(
  metadata: unknown
): z.infer<typeof blogMetadataSchema> {
  return blogMetadataSchema.parse(metadata);
}
