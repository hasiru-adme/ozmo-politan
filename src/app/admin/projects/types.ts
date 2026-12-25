import type { Billing } from "./PaymentsSection";

export type Milestone = { id: string; title: string; completed: boolean };

export type ProjectDoc = {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
};

/** Exactly what the server page hands to the client list (all plain, serialisable values). */
export type ProjectData = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  totalValue: string;
  createdAt: string;
  expectedLaunch: string | null;
  paymentPlan: { id: string } | null;
  billing: Billing | null;
  client: { name: string | null; email: string };
  milestones: Milestone[];
  documents: ProjectDoc[];
};
