import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface Exam {
  id: string;
  uuid?: string;
  name: string;
  academicLevel: string;
  educationalGroup: string;
  startDate: any;
  startTime: string;
  startDateUTC?: string;
  endDate: any;
  endTime: string;
  endDateUTC?: string;
  duration: string;
  relatedProgram: string;
  description: string;
  designers: string;
  editors: string;
  autoOpen: boolean;
  questions: Question[];
  /** تعداد سوال — برای لیست سبک وقتی questions خالی است */
  questionCount?: number;
  createdAt: string;
  status: "not-held" | "held" | "draft" | "in-progress";
  tarazStatus?: "pending" | "preview" | "processing" | "finalized" | "failed" | null;
  tarazParticipantCount?: number;
}

export interface Question {
  id: number;
  text: string;
  subject: string;
  image?: string;
  options: string[];
}

interface ExamsState {
  exams: Exam[];
}

const initialState: ExamsState = {
  exams: [],
};

const examsSlice = createSlice({
  name: "exams",
  initialState,
  reducers: {
    setExams: (state, action: PayloadAction<Exam[]>) => {
      state.exams = action.payload;
    },
    addExam: (
      state,
      action: PayloadAction<
        Omit<Exam, "id" | "createdAt" | "questions" | "status">
      >,
    ) => {
      const newExam: Exam = {
        ...action.payload,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        questions: [],
        status: "draft",
      };
      state.exams.push(newExam);
    },
    updateExam: (
      state,
      action: PayloadAction<{ id: string; exam: Partial<Exam> }>,
    ) => {
      const index = state.exams.findIndex((e) => e.id === action.payload.id);
      if (index !== -1) {
        state.exams[index] = { ...state.exams[index], ...action.payload.exam };
      }
    },
    deleteExam: (state, action: PayloadAction<string>) => {
      state.exams = state.exams.filter((e) => e.id !== action.payload);
    },
    addQuestion: (
      state,
      action: PayloadAction<{ examId: string; question: Question }>,
    ) => {
      const exam = state.exams.find((e) => e.id === action.payload.examId);
      if (exam) {
        // Remove imageFile if it exists (non-serializable)
        const { imageFile, ...questionData } = action.payload.question as any;
        exam.questions.push(questionData as Question);
      }
    },
    updateQuestion: (
      state,
      action: PayloadAction<{
        examId: string;
        questionId: number;
        question: Partial<Question>;
      }>,
    ) => {
      const exam = state.exams.find((e) => e.id === action.payload.examId);
      if (exam) {
        const questionIndex = exam.questions.findIndex(
          (q) => q.id === action.payload.questionId,
        );
        if (questionIndex !== -1) {
          // Remove imageFile if it exists (non-serializable)
          const { imageFile, ...questionData } = action.payload.question as any;
          exam.questions[questionIndex] = {
            ...exam.questions[questionIndex],
            ...questionData,
          };
        }
      }
    },
    deleteQuestion: (
      state,
      action: PayloadAction<{ examId: string; questionId: number }>,
    ) => {
      const exam = state.exams.find((e) => e.id === action.payload.examId);
      if (exam) {
        exam.questions = exam.questions.filter(
          (q) => q.id !== action.payload.questionId,
        );
      }
    },
    reorderQuestions: (
      state,
      action: PayloadAction<{ examId: string; questionIds: number[] }>,
    ) => {
      const exam = state.exams.find((e) => e.id === action.payload.examId);
      if (exam) {
        const reorderedQuestions = action.payload.questionIds
          .map((id) => exam.questions.find((q) => q.id === id))
          .filter((q): q is Question => q !== undefined);
        // Update IDs to reflect new order (1, 2, 3, ...)
        exam.questions = reorderedQuestions.map((q, idx) => ({
          ...q,
          id: idx + 1,
        }));
      }
    },
  },
});

export const {
  setExams,
  addExam,
  updateExam,
  deleteExam,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
} = examsSlice.actions;
export default examsSlice.reducer;
