import Tab from "../ui/Tab";

interface LessonTabsProps {
  lessons: string[];
  selectedLesson: string | null;
  switchLesson: (lesson: string) => void;
}

export default function LessonTabs({
  lessons,
  selectedLesson,
  switchLesson,
}: LessonTabsProps) {
  return (
    <div className="flex gap-4  mb-4">
      {lessons.map((lesson) => (
        <Tab
          key={lesson}
          label={lesson}
          active={lesson === selectedLesson}
          onClick={() => switchLesson(lesson)}
        />
      ))}
    </div>
  );
}
