import type { Application } from "./applications";

/**
 * Account roles. "member" is read-only (accounts from the old team feed).
 * "reader" is a public reader: never approved, never in the newsroom.
 */
export type Role = "admin" | "editor" | "reporter" | "member" | "reader";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  editor: "Editor",
  reporter: "Reporter",
  member: "Member (read only)",
  reader: "Reader",
};
export type ReactionKind = "like" | "celebrate" | "insightful";

export type Profile = {
  id: string;
  full_name: string;
  role: Role;
  approved: boolean;
  newsroom_request?: boolean;
  /** Where their newsroom application stands (migration 0015). */
  application?: Application;
  application_changed_at?: string | null;
  last_declined_at?: string | null;
};

export type Member = Profile & { created_at: string; newsroom_request: boolean };

/** A newsroom applicant's details, readable only by them and admins. */
export type MemberDetails = {
  user_id: string;
  phone: string;
  address_line: string;
  city: string;
  district: string;
  pincode: string;
  requested_role: "reporter" | "editor";
  beat: string | null;
};

export type Comment = {
  id: string;
  body: string;
  created_at: string;
  author: { id: string; full_name: string } | null;
};

export type Post = {
  id: string;
  body: string;
  link_url: string | null;
  media_path: string | null;
  media_type: "image" | "video" | null;
  pinned: boolean;
  created_at: string;
  author: { id: string; full_name: string } | null;
  comments: Comment[];
  reactions: { user_id: string; kind: ReactionKind }[];
};
