interface TeacherFrontmatter {
  name?: string;
  position?: string;
  photo?: string;
  isPublished?: boolean;
}

interface GalleryItem {
  teacher?: string;
  name?: string;
  position?: string;
  frontPicture?: string;
  slug?: string;
  isPublished?: boolean;
}

type TeacherModules = Record<string, { frontmatter: TeacherFrontmatter }>;

function portraitPath(path: string): string {
  const assetIndex = path.lastIndexOf('assets/');
  return assetIndex < 0 ? path : `../${path.slice(assetIndex)}`;
}

export function resolveDepartmentGallery(
  items: GalleryItem[],
  locale: string,
  teacherModules: TeacherModules
) {
  return items.filter((item) => item.isPublished !== false).map((item) => {
    const reference = typeof item.teacher === 'string' ? item.teacher.trim() : '';

    if (!reference) {
      return { ...item, frontPicture: portraitPath(item.frontPicture || '') };
    }

    const path = `/${reference.replace(/^\/+/, '')}`;
    const prefix = `/src/pages/teachers/${locale}/`;
    const teacher = path.startsWith(prefix) ? teacherModules[path]?.frontmatter : undefined;

    if (!teacher) {
      console.warn(`Teacher reference not found for ${locale}: ${reference}`);
      return {
        ...item,
        frontPicture: portraitPath(item.frontPicture || ''),
        slug: undefined,
        isPublished: false,
      };
    }

    return {
      ...item,
      name: item.name || teacher.name || '', // temporary solution before we distinguish the data for the teacher page and the department gallery
      position: item.position || teacher.position || '', // temporary solution before we distinguish the data for the teacher page and the department gallery
      frontPicture: portraitPath(item.frontPicture || teacher.photo || ''),
      slug: path.slice(prefix.length).replace(/\.mdx$/, ''),
      isPublished: teacher.isPublished === true,
    };
  });
}