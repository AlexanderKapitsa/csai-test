import { describe, expect, it, vi } from 'vitest';
import { resolveDepartmentGallery } from '../../src/utils/department-gallery';

const path = '/src/pages/teachers/uk/example.mdx';
const teacherModules = {
  [path]: {
    frontmatter: {
      name: 'Teacher name',
      position: 'Teacher position',
      photo: '../../../assets/teacher.jpg',
      isPublished: true,
    },
  },
};

describe('resolveDepartmentGallery', () => {
  it('uses the referenced teacher and keeps the department photo override', () => {
    const [item] = resolveDepartmentGallery([{
      teacher: path.slice(1),
      name: 'Old name',
      position: 'Old position',
      slug: 'old-slug',
      frontPicture: '/src/assets../../assets/department.jpg',
      isPublished: true,
    }], 'uk', teacherModules);

    expect(item).toMatchObject({
      name: 'Teacher name',
      position: 'Teacher position',
      slug: 'example',
      frontPicture: '../assets/department.jpg',
      isPublished: true,
    });
  });

  it('uses the teacher photo and disables links for unpublished teachers', () => {
    const modules = { [path]: { frontmatter: { ...teacherModules[path].frontmatter, isPublished: false } } };
    const [item] = resolveDepartmentGallery([{ teacher: path }], 'uk', modules);
    expect(item).toMatchObject({ frontPicture: '../assets/teacher.jpg', isPublished: false });
  });

  it('excludes hidden gallery entries and preserves legacy entries', () => {
    const result = resolveDepartmentGallery([
      { teacher: path, isPublished: false },
      { name: 'Legacy', slug: 'legacy', isPublished: true, frontPicture: '../../assets/legacy.jpg' },
    ], 'uk', teacherModules);
    expect(result).toEqual([{ name: 'Legacy', slug: 'legacy', isPublished: true, frontPicture: '../assets/legacy.jpg' }]);
  });

  it.each(['src/pages/teachers/en/example.mdx', 'src/pages/teachers/uk/missing.mdx'])('does not link an invalid reference: %s', (teacher) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const [item] = resolveDepartmentGallery([{ teacher, slug: 'legacy', isPublished: true }], 'uk', teacherModules);
    expect(item.slug).toBeUndefined();
    expect(item.isPublished).toBe(false);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});