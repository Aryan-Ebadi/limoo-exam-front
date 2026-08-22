import { Student } from "@/types/students";
import Button from "../ui/Button";

interface StudentHeaderProps {
  student: Student;
  timeLeft: string;
  totalQuestions: number;
  endExam: () => void;
}

export default function StudentHeader({
  student,
  timeLeft,
  totalQuestions,
  endExam,
}: StudentHeaderProps) {
  return (
    <div className="grid grid-cols-4 gap-4 text-sm">
      <div>نام: {student.name}</div>
      <div>زمان باقی مانده: {timeLeft}</div>
      <div>سؤالات: {totalQuestions}</div>
      <div className="text-right">
        <Button onClick={endExam}>پایان آزمون</Button>
      </div>
    </div>
  );
}
