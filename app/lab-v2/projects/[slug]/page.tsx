import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetail } from "@/components/project/ProjectDetail";
import { projectBySlug, projectsWithPages } from "@/data/projects";
import { labViewQuery } from "@/lib/lab-v2-pages";

/**
 * M1.4L.2: project pages of the lab, `/lab-v2/projects/[slug]`. Only projects
 * with approved detail content have one; every other slug is a 404. The 3D
 * scene is not mounted here. M1.5E: the lab itself moved to `/` (its "Open
 * project" links here; every way back leads to `/`), and these pages keep
 * their URLs and, until M1.5G, their noindex metadata and titles.
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return projectsWithPages().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/lab-v2/projects/[slug]">): Promise<Metadata> {
  const project = projectBySlug((await params).slug);
  if (!project?.detail) return {};
  return {
    title: `${project.name} — Lab v2 (experimental)`,
    description: project.detail.tagline,
    robots: { index: false, follow: false },
  };
}

export default async function ProjectPage({ params, searchParams }: PageProps<"/lab-v2/projects/[slug]">) {
  const project = projectBySlug((await params).slug);
  if (!project?.detail) notFound();
  return <ProjectDetail project={{ ...project, detail: project.detail }} view={labViewQuery(await searchParams)} />;
}
