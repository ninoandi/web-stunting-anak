import { MaterialDetail } from "@/components/learning/material-detail";
import { requireCurrentUser } from "@/lib/auth/current-user";
import {
  getLearningMaterialBySlug,
  getLearningMaterialSource,
} from "@/lib/services/learning-material-catalog";
import { learningMaterials } from "@/lib/mock-data/materials";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  return learningMaterials.map(({ slug: id }) => ({ id }));
}

export default async function LearningMaterialDetailPage({
  params,
}: PageProps<"/learning-material/[id]">) {
  await requireCurrentUser();
  const { id } = await params;
  const source = getLearningMaterialSource();
  if (source === "mock") {
    return <MaterialDetail slug={id} source={source} />;
  }

  const { material } = await getLearningMaterialBySlug(id);
  if (!material) {
    notFound();
  }

  return <MaterialDetail serverMaterial={material} slug={id} source={source} />;
}
