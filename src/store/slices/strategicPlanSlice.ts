import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface StrategicPlan {
  id: string;
  uuid: string;
  name: string;
  description: string;
}

interface StrategicPlanState {
  plans: StrategicPlan[];
}

const initialState: StrategicPlanState = {
  plans: [],
};

const strategicPlanSlice = createSlice({
  name: "strategicPlan",
  initialState,
  reducers: {
    setPlans: (
      state,
      action: PayloadAction<Array<{ uuid: string; name: string }>>,
    ) => {
      state.plans = action.payload.map((plan) => ({
        id: plan.uuid,
        uuid: plan.uuid,
        name: plan.name,
        description: "",
      }));
    },
    addPlan: (
      state,
      action: PayloadAction<Omit<StrategicPlan, "id" | "uuid">>,
    ) => {
      const generatedId = Date.now().toString();
      state.plans.push({
        id: generatedId,
        uuid: generatedId,
        ...action.payload,
      });
    },
    updatePlan: (
      state,
      action: PayloadAction<{
        id: string;
        plan: Partial<Omit<StrategicPlan, "id" | "uuid">>;
      }>,
    ) => {
      const planIndex = state.plans.findIndex((plan) => plan.id === action.payload.id);
      if (planIndex === -1) return;

      state.plans[planIndex] = {
        ...state.plans[planIndex],
        ...action.payload.plan,
      };
    },
    deletePlan: (state, action: PayloadAction<string>) => {
      state.plans = state.plans.filter((plan) => plan.id !== action.payload);
    },
  },
});

export const { setPlans, addPlan, updatePlan, deletePlan } =
  strategicPlanSlice.actions;
export default strategicPlanSlice.reducer;
