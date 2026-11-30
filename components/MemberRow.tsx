"use client";

import { useId, useState, useTransition } from "react";
import { setMember } from "@/app/actions";
import { initials } from "@/lib/format";
import { ROLE_LABELS, type Member, type Role } from "@/lib/types";

const ROLES: Role[] = ["reporter", "editor", "admin", "member"];

/**
 * One account on the Members page. Pending sign-ups are approved into the
 * chosen role; active accounts change role with an explicit Save, so a stray
 * arrow key on the list can't make someone an admin.
 */
export function MemberRow({ member, isSelf }: { member: Member; isSelf: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Sign-ups are usually reporters; active accounts start at their current role.
  const [role, setRole] = useState<Role>(member.approved ? member.role : "reporter");
  const selectId = useId();

  function run(nextRole: Role, approved: boolean) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await setMember(member.id, nextRole, approved);
        if (res.error) setError(res.error);
      } catch {
        setError("Couldn't save. Check your connection and try again.");
      }
    });
  }

  const joined = new Date(member.created_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <li className="member-row">
      <span className="avatar avatar-sm" aria-hidden="true">
        {initials(member.full_name)}
      </span>
      <span className="member-info">
        <strong>
          {member.full_name}
          {isSelf && " (you)"}
        </strong>
        <small>
          {member.approved ? ROLE_LABELS[member.role] : "Waiting for approval"}, joined {joined}
        </small>
      </span>
      {!isSelf && (
        <span className="member-actions">
          <label htmlFor={selectId} className="visually-hidden">
            {member.approved ? `Role for ${member.full_name}` : `Approve ${member.full_name} as`}
          </label>
          <select
            id={selectId}
            className="input member-role"
            value={role}
            disabled={pending}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          {!member.approved ? (
            <>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={pending}
                aria-busy={pending}
                onClick={() => run(role, true)}
              >
                Approve
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pending}
                aria-busy={pending}
                onClick={() => run("reader", false)}
              >
                Decline
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={pending || role === member.role}
                aria-busy={pending}
                onClick={() => run(role, true)}
              >
                Save role
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pending}
                aria-busy={pending}
                onClick={() => run("reader", false)}
              >
                Remove access
              </button>
            </>
          )}
        </span>
      )}
      {error && (
        <p className="error member-error" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}
