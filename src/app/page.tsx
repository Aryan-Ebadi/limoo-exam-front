"use client";

import MainContainer from "@/components/layout/MainContainer";
import LessonTabs from "@/components/exam/LessonTabs";
import QuestionCard from "@/components/exam/QuestionCard";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import {
  selectLesson,
  answerQuestion,
  setQuestionStatus,
  decrementTime,
} from "@/store/slices/examSlice";
import HeaderBar from "@/components/layout/HeaderBar";
import QuestionsModal from "@/components/exam/QuestionsModal";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import toast from "react-hot-toast";
import { useEffect, useState } from "react";

export default function Home() {
  const dispatch = useAppDispatch();
  const exam = useAppSelector((s) => s.exam);
  const selectedLesson = exam.selectedLesson;
  const activeSubjectIndex = exam.activeSubjectIndex;
  const answers = exam.answers;
  const questionStatuses = exam.questionStatuses;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { showConfirm, ConfirmDialogComponent } = useConfirmDialog();

  const lessons = exam.subjects.map((subject) => subject.name);

  const currentSubject = exam.subjects[activeSubjectIndex];
  const questions = currentSubject ? currentSubject.questions : [];

  useEffect(() => {
    if (!selectedLesson && exam.subjects.length > 0) {
      dispatch(selectLesson(exam.subjects[0].name));
    }
  }, [selectedLesson, exam.subjects, dispatch]);

  useEffect(() => {
    if (exam.timeLeft <= 0) {
      toast.error("زمان آزمون به پایان رسید!");
      return;
    }

    const interval = setInterval(() => {
      dispatch(decrementTime());
    }, 1000);

    return () => clearInterval(interval);
  }, [exam.timeLeft, dispatch]);

  useEffect(() => {
    if (exam.timeLeft === 300 && exam.timeLeft > 0) {
      toast("تنها 5 دقیقه تا پایان آزمون باقی مانده است!", {
        icon: "⚠️",
        duration: 4000,
      });
    }
  }, [exam.timeLeft]);

  const handleQuestionClick = (questionId: number, subjectName: string) => {
    const subjectIndex = exam.subjects.findIndex((s) => s.name === subjectName);
    if (subjectIndex !== -1) {
      dispatch(selectLesson(subjectName));

      setTimeout(() => {
        const element = document.getElementById(`question-${questionId}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 100);
    }
  };

  const handleEndExam = () => {
    const answeredCount = Object.values(questionStatuses).filter(
      (s) => s === "answered"
    ).length;
    const totalQuestions = exam.subjects.reduce(
      (total, subject) => total + subject.questions.length,
      0
    );

    showConfirm(
      `آیا مطمئن هستید که می‌خواهید آزمون را به پایان برسانید؟\n\nپاسخ داده شده: ${answeredCount} از ${totalQuestions}`,
      () => {
        toast.success("آزمون با موفقیت به پایان رسید!");
      }
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <HeaderBar
        onShowQuestions={() => setIsModalOpen(true)}
        onEndExam={handleEndExam}
      />
      <MainContainer>
        <div className="min-h-screen py-6">
          <LessonTabs
            lessons={lessons}
            selectedLesson={selectedLesson}
            switchLesson={(l) => dispatch(selectLesson(l))}
          />

          <div className="pt-6">
            {questions.length > 0 ? (
              questions.map((q) => (
                <div key={q.id} id={`question-${q.id}`}>
                  <QuestionCard
                    question={q}
                    answer={answers[q.id] || null}
                    status={questionStatuses[q.id] || null}
                    onAnswer={(val) =>
                      dispatch(answerQuestion({ id: q.id, answer: val }))
                    }
                    onStatusChange={(status) =>
                      dispatch(setQuestionStatus({ id: q.id, status }))
                    }
                  />
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 py-8">
                سوالی برای این درس وجود ندارد
              </div>
            )}
          </div>
        </div>
      </MainContainer>

      <QuestionsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onQuestionClick={handleQuestionClick}
      />
      {ConfirmDialogComponent}
    </div>
  );
}
