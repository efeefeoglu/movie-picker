import { NextResponse } from "next/server";
import { z } from "zod";
import { updateMovieDetails, updateMovieStatus } from "@/lib/db";

const schema = z.union([
  z.strictObject({ status: z.enum(["new", "watched", "alone", "secondary"]) }),
  z.strictObject({
    details: z.object({
      title: z.string().trim().min(1),
      categories: z.array(z.string().trim().min(1)).transform(genres => [...new Set(genres)]),
      poster_url: z.url({ protocol: /^https$/ }).nullable(),
      source_url: z.httpUrl().nullable(),
      imdb_rating: z.number().min(0).max(10)
        .refine(rating => Number.isInteger(rating * 10)).nullable(),
      metascore: z.int().min(0).max(100).nullable(),
      duration: z.int().min(1).max(32767).nullable(),
    }),
  }),
]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > BigInt("9223372036854775807")) {
    return NextResponse.json({ error: "Invalid movie ID." }, { status: 400 });
  }

  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) {
    return NextResponse.json({ error: "Check the movie details and try again." }, { status: 400 });
  }

  try {
    const movie = "status" in result.data
      ? await updateMovieStatus(id, result.data.status)
      : await updateMovieDetails(id, result.data.details);
    return movie ? NextResponse.json({ movie }) : NextResponse.json({ error: "Movie not found" }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "Could not save the movie. Please try again." }, { status: 500 });
  }
}
