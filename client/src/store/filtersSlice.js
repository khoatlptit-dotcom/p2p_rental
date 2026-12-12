import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  q: '',
  category: '',
  location: '',
  minPrice: '',
  maxPrice: '',
  startDate: '',
  endDate: '',
  sort: 'newest',
  page: 1,
  limit: 12,
};

const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setFilter: (state, action) => {
      const { key, value } = action.payload;
      return {
        ...state,
        [key]: value,
        page: key === 'page' ? value : 1,
      };
    },
    setFilters: (state, action) => ({
      ...state,
      ...action.payload,
      page: 1,
    }),
    setPage: (state, action) => ({
      ...state,
      page: Math.max(1, Number(action.payload) || 1),
    }),
    resetFilters: () => ({ ...initialState }),
  },
});

export const { setFilter, setFilters, setPage, resetFilters } = filtersSlice.actions;
export default filtersSlice.reducer;
