"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { requestNewsroom } from "@/app/actions";

/** The reader's "Ask to join" button on the newsroom's waiting page. */
export function JoinNewsroom() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        className="btn btn-primary"
        disabled={pending}
        aria-busy={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            try {
              const res = await requestNewsroom();
              if (res.error) setError(res.error);
              else router.refresh();
            } catch {
              setError("Couldn't send your request. Check your connection and try again.");
            }
          })
        }
      >
        {pending ? "Sending…" : "Ask to join the newsroom"}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
