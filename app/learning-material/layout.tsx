import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { MaterialsProvider } from "@/components/learning/materials-provider";
import { learningMaterials as mockMaterials } from "@/lib/mock-data/materials";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export default function LearningMaterialLayout({
  children,
}: {
  children: ReactNode;
}) {
  const source =
    process.env.LEARNING_MATERIALS_SOURCE === "mock" ? "mock" : "database";

  return (
    <MaterialsProvider
      initialMaterials={source === "mock" ? mockMaterials : []}
      source={source}
    >
      <div
        className={`${inter.variable} min-h-full`}
        style={{ fontFamily: "var(--font-inter), sans-serif" }}
      >
        {children}
      </div>
    </MaterialsProvider>
  );
}
