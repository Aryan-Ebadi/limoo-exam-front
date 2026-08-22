import { configureStore } from "@reduxjs/toolkit";
import examReducer from "./slices/examSlice";
import examsReducer from "./slices/examsSlice";
import strategicPlanReducer from "./slices/strategicPlanSlice";

export const store = configureStore({
  reducer: {
    exam: examReducer,
    exams: examsReducer,
    strategicPlan: strategicPlanReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
