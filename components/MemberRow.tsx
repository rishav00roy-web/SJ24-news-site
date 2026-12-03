"use client";

import { useId, useState, useTransition } from "react";
import { setMember } from "@/app/actions";
import { initials } from "@/lib/format";
import { ROLE_LABELS, type Member, type MemberDetails, type Role } from "@/lib/types";
import { districts } from "@/lib/sj24/catalog";

function day(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

const ROLES: Role[] = ["reporter", "editor", "admin", "member"];

/**
 * One account on the Members page. Pending sign-ups are approved into the
 * chosen role; active accounts change role with an explicit Save, so a stray
 * arrow key on the list can't make someone an admin.
 */
export function MemberRow({
  member,
  isSelf,
  details = null,
}: {
  member: Member;
  isSelf: boolean;
  /** For people waiting to join: what they told us. */
  details?: MemberDetails | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Sign-ups are usually reporters; active accounts start at their current role.
  const [role, setRole] = useState<Role>(member.approved ? member.role : (details?.requested_role ?? "reporter"));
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

  const joined = day(member.created_at);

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
          {!member.approved && member.last_declined_at && `. Declined before, on ${day(member.last_declined_at)}`}
        </small>
        {!member.approved &&
          (details ? (
            <dl className="member-details">
              <dt>Applying as</dt>
              <dd>{details.requested_role === "editor" ? "Editor" : "Reporter"}</dd>
              <dt>Mobile</dt>
              <dd>
                <a href={`tel:${details.phone}`}>{details.phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2")}</a>
              </dd>
              <dt>Address</dt>
              <dd>
                {details.address_line}, {details.city},{" "}
                {districts.find((d) => d.slug === details.district)?.name.en ?? details.district} {details.pincode}
              </dd>
              {details.beat && (
                <>
                  <dt>Area / beat</dt>
                  <dd>{details.beat}</dd>
                </>
              )}
            </dl>
          ) : (
            <span className="member-details-missing">
              No details yet. They&apos;ve been asked for their phone and address when they next sign in.
            </span>
          ))}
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
                title="They stay a reader, and the phone and address they gave are deleted"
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
                title="They become a reader again, and their phone and address are deleted"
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
