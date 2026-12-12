import { configureStore } from '@reduxjs/toolkit';
import bookingDraftReducer from './bookingDraftSlice';
import filtersReducer from './filtersSlice';

const store = configureStore({
  reducer: {
    filters: filtersReducer,
    bookingDraft: bookingDraftReducer,
  },
});

export default store;
