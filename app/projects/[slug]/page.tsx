import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetail } from "@/components/project/ProjectDetail";
import { projectBySlug, projectsWithPages } from "@/data/projects";
import { PROJECT_SEO } from "@/data/seo";
import { labViewQuery, projectPath } from "@/lib/lab-v2-pages";
import { pageMetadata } from "@/lib/seo";

/**
 * M1.4L.2: project pages of the lab. Only projects with approved detail
 * content have one; every other slug (Koreez included) is a 404. The 3D scene
 * is not mounted here. M1.5E: the lab itself moved to `/` (its "Open project"
 * links here; every way back leads to `/`). M1.5G: public metadata
 * (data/seo.ts), a canonical URL without the view parameters, and robots by
 * build stage (lib/seo.ts). M1.5G.1: the route is `/projects/[slug]`, moved
 * unchanged from `/lab-v2/projects/[slug]`, which redirects here
 * (next.config.ts).
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return projectsWithPages().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const project = projectBySlug((await params).slug);
  if (!project?.detail) return {};
  const seo = PROJECT_SEO[project.id];
  return pageMetadata({
    title: seo?.title ?? project.name,
    description: seo?.description ?? project.summary ?? project.detail.tagline,
    path: projectPath(project.slug),
  });
}

export default async function ProjectPage({ params, searchParams }: PageProps<"/projects/[slug]">) {
  const project = projectBySlug((await params).slug);
  if (!project?.detail) notFound();
  return <ProjectDetail project={{ ...project, detail: project.detail }} view={labViewQuery(await searchParams)} />;
}
