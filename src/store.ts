import { configureStore, createSlice } from '@reduxjs/toolkit';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { ActivityStats, HubData, Report, ReportStatus, SafeUser, TeamUser, UserRole } from './data';

interface LoginInput {
  email: string;
  password: string;
}

interface RegisterInput extends LoginInput {
  name: string;
}

type NewReport = Pick<Report, 'title' | 'category' | 'severity' | 'description'>;

const rawBaseQuery = fetchBaseQuery({ baseUrl: '/api', credentials: 'include' });

// Access token bitince refresh cookie'si ile yenileyip isteği bir kez tekrarlar.
const baseQueryWithReauth = async (
  args: Parameters<typeof rawBaseQuery>[0],
  api: Parameters<typeof rawBaseQuery>[1],
  extraOptions: Parameters<typeof rawBaseQuery>[2],
) => {
  let result = await rawBaseQuery(args, api, extraOptions);
  const url = typeof args === 'string' ? args : args.url;
  const isAuthCall = url.includes('/auth/');
  if (result.error && result.error.status === 401 && !isAuthCall) {
    const refresh = await rawBaseQuery({ url: '/auth/refresh', method: 'POST' }, api, extraOptions);
    if (!refresh.error) result = await rawBaseQuery(args, api, extraOptions);
  }
  return result;
};

export const cyberGuardApi = createApi({
  reducerPath: 'cyberGuardApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['HubData', 'Me'],
  endpoints: builder => ({
    getHubData: builder.query<HubData & { me: SafeUser }, void>({
      query: () => '/bootstrap',
      providesTags: ['HubData'],
    }),
    getMe: builder.query<{ user: SafeUser }, void>({
      query: () => '/auth/me',
      providesTags: ['Me'],
    }),
    getActivity: builder.query<ActivityStats, void>({
      query: () => '/stats/activity',
      providesTags: ['HubData'],
    }),
    login: builder.mutation<{ user: SafeUser }, LoginInput>({
      query: body => ({ url: '/auth/login', method: 'POST', body }),
      invalidatesTags: ['HubData', 'Me'],
    }),
    register: builder.mutation<{ user: SafeUser }, RegisterInput>({
      query: body => ({ url: '/auth/register', method: 'POST', body }),
      invalidatesTags: ['HubData', 'Me'],
    }),
    logout: builder.mutation<{ ok: boolean }, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      invalidatesTags: ['HubData', 'Me'],
    }),
    createReport: builder.mutation<{ report: Report }, NewReport>({
      query: body => ({ url: '/reports', method: 'POST', body }),
      invalidatesTags: ['HubData'],
    }),
    updateStatus: builder.mutation<{ report: Report }, { id: string; status: ReportStatus }>({
      query: ({ id, status }) => ({ url: `/reports/${encodeURIComponent(id)}/status`, method: 'PATCH', body: { status } }),
      invalidatesTags: ['HubData'],
    }),
    togglePriority: builder.mutation<{ priority: string[] }, string>({
      query: id => ({ url: `/reports/${encodeURIComponent(id)}/priority`, method: 'POST' }),
      invalidatesTags: ['HubData'],
    }),
    setCheck: builder.mutation<{ ok: boolean }, { key: string; checked: boolean }>({
      query: ({ key, checked }) => ({ url: `/checks/${encodeURIComponent(key)}`, method: 'PUT', body: { checked } }),
      invalidatesTags: ['HubData'],
    }),
    toggleUser: builder.mutation<{ user: TeamUser }, string>({
      query: id => ({ url: `/users/${encodeURIComponent(id)}/active`, method: 'PATCH' }),
      invalidatesTags: ['HubData'],
    }),
  }),
});

const interfaceSlice = createSlice({
  name: 'interface',
  initialState: { role: 'user' as UserRole },
  reducers: {
    setRole(state, action: { payload: UserRole }) {
      state.role = action.payload;
    },
  },
});

export const { setRole } = interfaceSlice.actions;

export const store = configureStore({
  reducer: {
    interface: interfaceSlice.reducer,
    [cyberGuardApi.reducerPath]: cyberGuardApi.reducer,
  },
  middleware: getDefaultMiddleware => getDefaultMiddleware().concat(cyberGuardApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const {
  useGetHubDataQuery,
  useGetMeQuery,
  useGetActivityQuery,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useCreateReportMutation,
  useUpdateStatusMutation,
  useTogglePriorityMutation,
  useSetCheckMutation,
  useToggleUserMutation,
} = cyberGuardApi;
