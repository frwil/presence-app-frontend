// mobile/src/store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux';
import authReducer from './slices/authSlice';
import presenceReducer from './slices/presenceSlice';
import siteReducer from './slices/siteSlice';
import notificationReducer from './slices/notificationSlice';
import tourneeReducer from './slices/tourneeSlice'; 
import { injectStore } from '../services/api';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    presences: presenceReducer,
    sites: siteReducer,
    notifications: notificationReducer,
    tournees: tourneeReducer, // Ajout
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

injectStore(store);


export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;