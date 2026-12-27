import { redirect } from "next/navigation";

export default async function MarketplaceMaterialRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/materials/${id}`);
}
