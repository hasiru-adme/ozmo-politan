import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/ui";

async function saveManager(formData: FormData) {
  "use server";
  await requireAdmin();
  const get = (k: string) => String(formData.get(k) ?? "").trim().slice(0, 150) || null;
  await prisma.project.update({
    where: { id: String(formData.get("id")) },
    data: { managerName: get("name"), managerEmail: get("email"), managerPhone: get("phone") },
  });
  revalidatePath("/admin/managers");
  revalidatePath("/dashboard");
}

const field = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm";

export default async function ManagersPage() {
  await requireAdmin();
  const projects = await prisma.project.findMany({ include: { client: true }, orderBy: { createdAt: "desc" } });

  return (
    <div>
      <PageHeader title="Client managers" description="The person each client sees on their dashboard. Clear the name and save to remove." />
      {!projects.length && <p className="text-sm">No projects yet.</p>}
      {projects.map((p) => (
        <form key={`${p.id}-${p.updatedAt.getTime()}`} action={saveManager} className="mb-3 rounded-xl border border-line bg-white p-4">
          <p className="mb-2 font-semibold">{p.name} · {p.client.name || p.client.email}</p>
          <input type="hidden" name="id" value={p.id} />
          <div className="grid gap-2 sm:grid-cols-4">
            <input name="name" aria-label="Manager name" placeholder="Manager name" defaultValue={p.managerName ?? ""} className={field} />
            <input name="email" type="email" aria-label="Manager email" placeholder="Email" defaultValue={p.managerEmail ?? ""} className={field} />
            <input name="phone" type="tel" aria-label="Manager phone" placeholder="Phone" defaultValue={p.managerPhone ?? ""} className={field} />
            <button className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white">Save</button>
          </div>
        </form>
      ))}
    </div>
  );
}
