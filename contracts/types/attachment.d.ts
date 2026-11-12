// Generado desde contracts/schemas. No editar a mano.

export interface Attachment {
  attachmentId: string;
  recipeId: string;
  status: "local" | "uploading" | "available";
  mime: "image/jpeg" | "image/png" | "image/heic";
  size: number;
}
