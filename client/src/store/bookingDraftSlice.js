import { createSlice } from '@reduxjs/toolkit';
import {
  addDaysToDateInput,
  calculateDraftSummary,
  toDateInputValue,
} from '../utils/dateHelpers';

const initialState = {
  item: null,
  startDate: '',
  endDate: '',
  note: '',
  rentalDays: 0,
  rentalFee: 0,
  depositAmount: 0,
  totalAmount: 0,
  holdStartedAt: null,
};

const bookingDraftSlice = createSlice({
  name: 'bookingDraft',
  initialState,
  reducers: {
    initBookingDraft: (_state, action) => {
      const { item, startDate, endDate, note = '' } = action.payload;
      const defaultStart = startDate || addDaysToDateInput(toDateInputValue(), 1);
      const defaultEnd = endDate || addDaysToDateInput(defaultStart, 2);
      const summary = calculateDraftSummary({
        startDate: defaultStart,
        endDate: defaultEnd,
        pricePerDay: item?.pricePerDay || 0,
        depositAmount: item?.depositAmount || 0,
      });

      return {
        item,
        startDate: defaultStart,
        endDate: defaultEnd,
        note,
        ...summary,
        holdStartedAt: Date.now(),
      };
    },
    updateDraftDates: (state, action) => {
      const { startDate, endDate } = action.payload;
      const nextStart = startDate !== undefined ? startDate : state.startDate;
      const nextEnd = endDate !== undefined ? endDate : state.endDate;
      const summary = calculateDraftSummary({
        startDate: nextStart,
        endDate: nextEnd,
        pricePerDay: state.item?.pricePerDay || 0,
        depositAmount: state.item?.depositAmount || 0,
      });

      return {
        ...state,
        startDate: nextStart,
        endDate: nextEnd,
        ...summary,
      };
    },
    updateDraftNote: (state, action) => ({
      ...state,
      note: action.payload,
    }),
    clearBookingDraft: () => ({ ...initialState }),
  },
});

export const {
  initBookingDraft,
  updateDraftDates,
  updateDraftNote,
  clearBookingDraft,
} = bookingDraftSlice.actions;

export default bookingDraftSlice.reducer;
