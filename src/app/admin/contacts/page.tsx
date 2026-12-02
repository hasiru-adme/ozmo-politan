import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/ui";
import ContactList from "./ContactList";

export default async function ContactsPage() {
  await requireAdmin();
  const submissions = await prisma.contactSubmission.findMany({
    orderBy: { createdAt: "desc" },
    take: 200, // hard cap so the page can't grow without limit
  });

  return (
    <div>
      <PageHeader title="Contact submissions" description="Enquiries from the website contact form." />
      <ContactList
        submissions={submissions.map((s) => ({
          id: s.id,
          name: s.name,
          email: s.email,
          phone: s.phone,
          message: s.message,
          status: s.status,
          marketingConsent: s.marketingConsent,
          createdAt: s.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
