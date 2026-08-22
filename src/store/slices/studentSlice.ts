import { createSlice } from "@reduxjs/toolkit";

const studentSlice = createSlice({
  name: "student",
  initialState: {
    name: "Amin",
    grade: "دوازدهم",
  },
  reducers: {
    setStudent(state, action) {
      Object.assign(state, action.payload);
    },
  },
});

export const { setStudent } = studentSlice.actions;
export default studentSlice.reducer;
