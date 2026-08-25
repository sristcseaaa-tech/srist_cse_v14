// The three Exam Cell year pages, keyed by year value ("1"|"2"|"3") — kept
// in sync with server/utils/examYears.js.
const examYears = [
  { year: "1", slug: "1st-year", path: "/exam-cells/1st-year", label: "1st Year" },
  { year: "2", slug: "2nd-year", path: "/exam-cells/2nd-year", label: "2nd Year" },
  { year: "3", slug: "3rd-year", path: "/exam-cells/3rd-year", label: "3rd Year" }
];

export default examYears;

export const examYearList = examYears;

export function examYearBySlug(slug) {
  return examYears.find((y) => y.slug === slug);
}
