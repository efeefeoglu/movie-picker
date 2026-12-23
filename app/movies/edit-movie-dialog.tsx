"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Movie, MovieDetails } from "@/lib/types";

export default function EditMovieDialog({ movie, onSave, onClose }: {
  movie: Movie;
  onSave: (movie: Movie) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const value = (name: keyof MovieDetails) => String(form.get(name) ?? "").trim();
    const number = (name: keyof MovieDetails) => value(name) === "" ? null : Number(value(name));
    const details: MovieDetails = {
      title: value("title"),
      categories: value("categories").split(",").map(genre => genre.trim()).filter(Boolean),
      source_url: value("source_url") || null,
      poster_url: value("poster_url") || null,
      imdb_rating: number("imdb_rating"),
      metascore: number("metascore"),
      duration: number("duration"),
    };

    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/movies/${movie.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ details }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Could not save the movie. Please try again.");
        return;
      }
      onSave(result.movie);
      dialog.current?.close();
    } catch {
      setError("Could not save the movie. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog className="edit-movie-dialog" ref={dialog} aria-labelledby="edit-movie-heading"
      onClose={onClose} onCancel={event => { if (saving) event.preventDefault(); }}>
      <h2 id="edit-movie-heading">Edit movie</h2>
      <form onSubmit={save}>
        <fieldset disabled={saving}>
          <label>Title<input name="title" defaultValue={movie.title} required /></label>
          <label>Genres<input name="categories" defaultValue={movie.categories.join(", ")} placeholder="Separate genres with commas" /></label>
          <label>Watch URL<input name="source_url" type="url" defaultValue={movie.source_url ?? ""} /></label>
          <label>Poster URL<input name="poster_url" type="url" defaultValue={movie.poster_url ?? ""} placeholder="https://" /></label>
          <div className="edit-movie-numbers">
            <label>IMDb rating<input name="imdb_rating" type="number" min="0" max="10" step="0.1" defaultValue={movie.imdb_rating ?? ""} /></label>
            <label>Metascore<input name="metascore" type="number" min="0" max="100" defaultValue={movie.metascore ?? ""} /></label>
            <label>Runtime (min)<input name="duration" type="number" min="1" max="32767" defaultValue={movie.duration ?? ""} /></label>
          </div>
        </fieldset>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="edit-movie-actions">
          <button type="button" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
        </div>
      </form>
    </dialog>
  );
}
