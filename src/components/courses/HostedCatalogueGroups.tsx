import { AuCatalogueCourseCard } from "@/components/courses/AuCatalogueCourseCard";
import type { CatalogueCourseView } from "@/types/catalogue";

const CATEGORY_ORDER = [
  "Test",
  "Beauty",
  "Psychology, counselling and mental health",
  "Administration",
  "Business",
  "Management",
  "Sales and marketing",
  "Event planning, tourism and hospitality",
  "Personal training, nutrition and wellness",
  "Animal care and wildlife",
  "Trades and technical skills",
  "IT",
  "Other courses",
];

export function groupHostedCourses(courses: CatalogueCourseView[]) {
  const groups = new Map<string, CatalogueCourseView[]>();
  for (const course of courses) {
    const name = course.category || "Other courses";
    const list = groups.get(name) || [];
    list.push(course);
    groups.set(name, list);
  }
  for (const list of groups.values()) {
    list.sort((left, right) => left.title.localeCompare(right.title));
  }
  return [...groups.keys()]
    .sort((left, right) => {
      const leftIndex = CATEGORY_ORDER.indexOf(left);
      const rightIndex = CATEGORY_ORDER.indexOf(right);
      if (leftIndex === -1 && rightIndex === -1) return left.localeCompare(right);
      if (leftIndex === -1) return 1;
      if (rightIndex === -1) return -1;
      return leftIndex - rightIndex;
    })
    .map((name) => ({ name, courses: groups.get(name) || [] }));
}

export function HostedCatalogueGroups({
  courses,
  categoryColour = "",
}: {
  courses: CatalogueCourseView[];
  categoryColour?: string;
}) {
  const groups = groupHostedCourses(courses);
  const colour = /^#[0-9A-Fa-f]{6}$/.test(categoryColour) ? categoryColour : "";
  return (
    <div style={colour ? { ["--catalogue-category" as string]: colour } : undefined}>
      {groups.map((group) => (
        <section key={group.name} className="course-catalogue-group" aria-labelledby={`category-${group.name}`}>
          <h2 id={`category-${group.name}`}>{group.name}</h2>
          <div className="course-grid course-grid--compact">
            {group.courses.map((course) => (
              <AuCatalogueCourseCard key={course.code || course.slug} course={course} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
