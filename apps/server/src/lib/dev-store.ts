export const ULID = /^[0-9A-HJKMNP-TV-Z]{26}$/;

export const SLIDES = new Map<string, { uploadedBy: string }>([
  ["01JABCDEFGHJKMNPQRSTVWXYZ0", { uploadedBy: "yuxtu" }],
]);

export type CommentRow = {
  id: string;
  slideId: string;
  body: string;
  commentedBy: string;
  createdAt: Date;
  editedAt: Date | null;
};

export const COMMENTS = new Map<string, CommentRow>();
