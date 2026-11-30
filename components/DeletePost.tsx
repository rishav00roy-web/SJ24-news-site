"use client";

import { useState, useTransition } from "react";
import { deletePost } from "@/app/actions";
import { Trash } from "./icons";

// Two-step inline confirm instead of a browser dialog. If the delete fails,
// it stays on the confirm step and says why.
export function DeletePost({ postId, mediaPath }: { postId: string; mediaPath: string | null }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await deletePost(postId, mediaPath);
        if (res.error) setError(res.error);
      } catch {
        setError("Couldn't delete the post. Check your connection and try again.");
      }
    });
  }

  if (!confirming) {
    return (
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(true)}>
        <Trash /> Delete
      </button>
    );
  }
  return (
    <span className="confirm-actions">
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={() => {
          setConfirming(false);
          setError(null);
        }}
        disabled={pending}
      >
        Keep
      </button>
      <button
        type="button"
        className="btn btn-danger btn-sm"
        disabled={pending}
        aria-busy={pending}
        onClick={remove}
      >
        {pending ? "Deleting…" : "Delete post"}
      </button>
      {error && (
        <span className="error confirm-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
