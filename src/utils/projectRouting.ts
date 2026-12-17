import { PROJECTS, type ProjectItem } from '../data/projects';

const PROJECT_ROUTE_REGEX = /^\/proyecto\/([^/]+)\/?$/;

export function parseProjectSlugFromPath(pathname: string): string | null {
  const match = PROJECT_ROUTE_REGEX.exec(pathname.trim());
  if (!match) return null;

  let rawSlug: string;
  try {
    rawSlug = decodeURIComponent(match[1]).toLowerCase();
  } catch {
    return null;
  }

  const exists = PROJECTS.some((project) => project.slug === rawSlug);
  return exists ? rawSlug : null;
}

export function buildProjectPath(slug: string): string {
  return `/proyecto/${encodeURIComponent(slug)}`;
}

export function getProjectBySlug(slug: string | null): ProjectItem | null {
  if (!slug) return null;
  return PROJECTS.find((project) => project.slug === slug) ?? null;
}

export function getNextProject(slug: string): ProjectItem {
  const currentIndex = PROJECTS.findIndex((project) => project.slug === slug);
  if (currentIndex === -1) {
    return PROJECTS[0];
  }
  return PROJECTS[(currentIndex + 1) % PROJECTS.length];
}
