"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { submitNewsroomDetails } from "@/app/actions";
import { NewsroomDetailsFields } from "./NewsroomDetailsFields";
import { checkDetails, emptyDetails, type NewsroomDetails } from "@/lib/newsroom-details";

/** Asking to join the newsroom: the reader's details, then an admin decides. */
export function JoinNewsroom({ label = "Ask to join the newsroom" }: { label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<NewsroomDetails>(emptyDetails);

  function submit(e: FormEvent) {
    e.preventDefault();
    const problem = checkDetails(details);
    if (problem) return setError(problem);
    setError(null);
    startTransition(async () => {
      try {
        const res = await submitNewsroomDetails(details);
        if (res.error) setError(res.error);
        else router.refresh();
      } catch {
        setError("Couldn't send your request. Check your connection and try again.");
      }
    });
  }

  return (
    <form className="join-form" onSubmit={submit} noValidate>
      <NewsroomDetailsFields value={details} onChange={setDetails} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary" disabled={pending} aria-busy={pending}>
        {pending ? "Sending…" : label}
      </button>
    </form>
  );
}
