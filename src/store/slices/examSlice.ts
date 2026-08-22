import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface Question {
  id: number;
  uuid?: string;
  text: string;
  options: string[];
  imageUrl?: string | null;
  answer?: string;
  scheduleUUID?: string | null;
  lessonSubjectUUID?: string | null;
  subjectName?: string;
}

export interface Subject {
  name: string;
  questions: Question[];
}

export interface OverlapSubTitle {
  uuid: string;
  name: string;
}

export interface OverlapGroup {
  parentLessonSubjectUUID: string;
  parentName: string;
  scheduleUUID?: string | null;
  subTitles: OverlapSubTitle[];
}

export interface ExamSchedule {
  uuid: string;
  title: string;
  duration: number;
  order: number;
}

/** پنجرهٔ زمانی دفترچه، همان‌طور که سرور محاسبه و اعلام کرده است */
export interface ExamBookletWindow {
  uuid: string;
  title: string;
  order: number;
  startsAt: string;
  endsAt: string;
  durationSeconds: number;
}

export interface ScheduleSettings {
  enabled: boolean;
  allowScheduleNavigation: boolean;
  useTimeRanges: boolean;
}

export type ExamMode = "lesson" | "booklet";

export type QuestionStatus = "answered" | "skipped" | "doubtful" | null;

export interface ExamState {
  studentName: string;
  examDate: string;
  examName: string;
  examUUID: string | null;
  attemptUUID: string | null;
  timeLeft: number;
  initialTime: number;
  deadlineAt: string | null;
  subjects: Subject[];
  questionsFlat: Question[];
  schedules: ExamSchedule[];
  bookletWindows: ExamBookletWindow[];
  overlapGroups: OverlapGroup[];
  scheduleSettings: ScheduleSettings | null;
  examMode: ExamMode;
  startedAt: string | null;
  activeSubjectIndex: number;
  selectedLesson: string | null;
  answers: Record<number, string>;
  questionStatuses: Record<number, QuestionStatus>;
  hydrated: boolean;
}

const emptyState: ExamState = {
  studentName: "",
  examDate: new Date().toLocaleDateString("fa-IR"),
  examName: "",
  examUUID: null,
  attemptUUID: null,
  timeLeft: 0,
  initialTime: 0,
  deadlineAt: null,
  subjects: [],
  questionsFlat: [],
  schedules: [],
  bookletWindows: [],
  overlapGroups: [],
  scheduleSettings: null,
  examMode: "lesson",
  startedAt: null,
  activeSubjectIndex: 0,
  selectedLesson: null,
  answers: {},
  questionStatuses: {},
  hydrated: false,
};

function resolveExamMode(settings: ScheduleSettings | null): ExamMode {
  if (settings?.enabled && settings.useTimeRanges) {
    return "booklet";
  }
  return "lesson";
}

const examSlice = createSlice({
  name: "exam",
  initialState: emptyState,
  reducers: {
    hydrateStudentExam: (
      state,
      action: PayloadAction<{
        studentName?: string;
        examName: string;
        examUUID: string;
        attemptUUID?: string | null;
        timeLeft: number;
        initialTime?: number;
        deadlineAt?: string | null;
        subjects: Subject[];
        questionsFlat?: Question[];
        schedules?: ExamSchedule[];
        bookletWindows?: ExamBookletWindow[];
        overlapGroups?: OverlapGroup[];
        scheduleSettings?: ScheduleSettings | null;
        startedAt?: string | null;
        selectedLesson?: string | null;
      }>,
    ) => {
      const {
        studentName,
        examName,
        examUUID,
        attemptUUID,
        timeLeft,
        initialTime,
        deadlineAt,
        subjects,
        questionsFlat,
        schedules,
        bookletWindows,
        overlapGroups,
        scheduleSettings,
        startedAt,
        selectedLesson,
      } = action.payload;

      state.studentName = studentName || state.studentName || "دانش‌آموز";
      state.examName = examName;
      state.examUUID = examUUID;
      state.attemptUUID = attemptUUID || null;
      state.examDate = new Date().toLocaleDateString("fa-IR");
      state.timeLeft = Math.max(0, timeLeft);
      state.initialTime = Math.max(0, initialTime ?? timeLeft);
      state.deadlineAt = deadlineAt || null;
      state.subjects = subjects;
      state.questionsFlat =
        questionsFlat ||
        subjects.flatMap((subject) =>
          subject.questions.map((q) => ({
            ...q,
            subjectName: q.subjectName || subject.name,
          })),
        );
      state.schedules = schedules || [];
      state.bookletWindows = bookletWindows || [];
      state.overlapGroups = overlapGroups || [];
      state.scheduleSettings = scheduleSettings || null;
      state.examMode = resolveExamMode(scheduleSettings || null);
      state.startedAt = startedAt || null;
      state.activeSubjectIndex = 0;
      state.selectedLesson =
        selectedLesson || subjects[0]?.name || null;
      state.answers = {};
      state.questionStatuses = {};
      state.hydrated = true;
    },

    restoreAnswers: (
      state,
      action: PayloadAction<{
        answers: Record<number, string>;
        questionStatuses: Record<number, QuestionStatus>;
      }>,
    ) => {
      state.answers = action.payload.answers || {};
      state.questionStatuses = action.payload.questionStatuses || {};
    },

    selectLesson: (state, action: PayloadAction<string>) => {
      state.selectedLesson = action.payload;
      const subjectIndex = state.subjects.findIndex(
        (s) => s.name === action.payload,
      );
      if (subjectIndex !== -1) {
        state.activeSubjectIndex = subjectIndex;
      }
    },

    answerQuestion: (
      state,
      action: PayloadAction<{ id: number; answer: string | null }>,
    ) => {
      const { id, answer } = action.payload;
      // فقط پاسخ عوض می‌شود؛ برچسب‌هایی مثل شک‌دار / بعداً دست‌نخورده می‌مانند
      if (answer === null) {
        delete state.answers[id];
      } else {
        state.answers[id] = answer;
      }
    },

    setQuestionStatus: (
      state,
      action: PayloadAction<{ id: number; status: QuestionStatus }>,
    ) => {
      if (action.payload.status === null) {
        delete state.questionStatuses[action.payload.id];
      } else {
        state.questionStatuses[action.payload.id] = action.payload.status;
      }
    },

    decrementTime: (state) => {
      if (state.timeLeft > 0) {
        state.timeLeft -= 1;
      }
    },

    setTime: (state, action: PayloadAction<number>) => {
      state.timeLeft = Math.max(0, action.payload);
    },

    setDeadlineAt: (state, action: PayloadAction<string | null>) => {
      state.deadlineAt = action.payload;
    },

    setBookletWindows: (
      state,
      action: PayloadAction<ExamBookletWindow[]>,
    ) => {
      state.bookletWindows = action.payload;
    },

    /** serverNowMs باید از ساعت همگام‌شده با سرور بیاید، نه مستقیم از Date.now */
    syncTimeFromDeadline: (
      state,
      action: PayloadAction<{ serverNowMs: number }>,
    ) => {
      if (!state.deadlineAt) return;
      const deadlineMs = new Date(state.deadlineAt).getTime();
      if (Number.isNaN(deadlineMs)) return;
      const next = Math.max(
        0,
        Math.floor((deadlineMs - action.payload.serverNowMs) / 1000),
      );
      if (state.timeLeft !== next) {
        state.timeLeft = next;
      }
    },

    resetExamState: (state) => {
      // اگر از قبل خالی است state را عوض نکن؛ وگرنه هر cleanup باعث رندر دوباره می‌شود
      if (!state.hydrated && !state.examUUID && !state.attemptUUID) {
        return;
      }
      return { ...emptyState };
    },
  },
});

export const {
  hydrateStudentExam,
  restoreAnswers,
  selectLesson,
  answerQuestion,
  setQuestionStatus,
  decrementTime,
  setTime,
  setDeadlineAt,
  setBookletWindows,
  syncTimeFromDeadline,
  resetExamState,
} = examSlice.actions;
export default examSlice.reducer;
