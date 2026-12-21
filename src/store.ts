import { configureStore, createSlice } from '@reduxjs/toolkit';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { ActivityStats, GroupMember, HubData, Profile, Report, ReportComment, ReportStatus, SafeUser, Team, TeamUser, UserRole } from './data';

interface LoginInput {
  email: string;
  password: string;
}

interface RegisterInput extends LoginInput {
  name: string;
}

type NewReport = Pick<Report, 'title' | 'category' | 'severity' | 'description'>;

export interface LoginResult {
  user?: SafeUser;
  mfaRequired?: boolean;
  token?: string;
}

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
    getProfile: builder.query<{ profile: Profile }, void>({
      query: () => '/profile',
      providesTags: ['Me', 'HubData'],
    }),
    updateProfile: builder.mutation<{ profile: Profile }, { name: string; initials: string }>({
      query: body => ({ url: '/profile', method: 'PATCH', body }),
      invalidatesTags: ['Me', 'HubData'],
    }),
    changeEmail: builder.mutation<{ email: string; emailVerified: boolean }, { email: string; confirmation: string }>({
      query: body => ({ url: '/profile/email', method: 'PATCH', body }),
      invalidatesTags: ['Me', 'HubData'],
    }),
    changePassword: builder.mutation<{ ok: boolean }, { currentPassword: string; newPassword: string }>({
      query: body => ({ url: '/profile/password', method: 'PATCH', body }),
    }),
    uploadAvatar: builder.mutation<{ avatarUrl: string }, string>({
      query: dataUrl => ({ url: '/profile/avatar', method: 'POST', body: { dataUrl } }),
      invalidatesTags: ['Me', 'HubData'],
    }),
    login: builder.mutation<LoginResult, LoginInput>({
      query: body => ({ url: '/auth/login', method: 'POST', body }),
      invalidatesTags: ['HubData', 'Me'],
    }),
    register: builder.mutation<{ user: SafeUser }, RegisterInput>({
      query: body => ({ url: '/auth/register', method: 'POST', body }),
      invalidatesTags: ['HubData', 'Me'],
    }),
    logout: builder.mutation<{ ok: boolean }, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
    }),
    verifyEmail: builder.query<{ ok: boolean }, string>({
      query: token => `/auth/verify?token=${encodeURIComponent(token)}`,
    }),
    resendVerification: builder.mutation<{ ok: boolean }, string>({
      query: email => ({ url: '/auth/resend-verification', method: 'POST', body: { email } }),
    }),
    forgotPassword: builder.mutation<{ ok: boolean }, string>({
      query: email => ({ url: '/auth/forgot', method: 'POST', body: { email } }),
    }),
    resetPassword: builder.mutation<{ ok: boolean }, { token: string; password: string }>({
      query: body => ({ url: '/auth/reset', method: 'POST', body }),
    }),
    mfaSetup: builder.mutation<{ secret: string; uri: string; qr: string }, void>({
      query: () => ({ url: '/auth/mfa/setup', method: 'POST' }),
    }),
    mfaEnable: builder.mutation<{ ok: boolean }, string>({
      query: code => ({ url: '/auth/mfa/enable', method: 'POST', body: { code } }),
    }),
    mfaDisable: builder.mutation<{ ok: boolean }, string>({
      query: code => ({ url: '/auth/mfa/disable', method: 'POST', body: { code } }),
      invalidatesTags: ['Me'],
    }),
    mfaVerify: builder.mutation<{ user: SafeUser }, { token: string; code: string }>({
      query: body => ({ url: '/auth/mfa/verify', method: 'POST', body }),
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
    updateReportDetails: builder.mutation<{ report: Report }, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({ url: `/reports/${encodeURIComponent(id)}/details`, method: 'PATCH', body }),
      invalidatesTags: ['HubData'],
    }),
    getComments: builder.query<{ comments: ReportComment[] }, string>({
      query: id => `/reports/${encodeURIComponent(id)}/comments`,
      providesTags: ['HubData'],
    }),
    addComment: builder.mutation<{ comment: ReportComment }, { id: string; body: string }>({
      query: ({ id, body }) => ({ url: `/reports/${encodeURIComponent(id)}/comments`, method: 'POST', body: { body } }),
      invalidatesTags: ['HubData'],
    }),
    retest: builder.mutation<{ report: Report }, { id: string; passed: boolean }>({
      query: ({ id, passed }) => ({ url: `/reports/${encodeURIComponent(id)}/retest`, method: 'POST', body: { passed } }),
      invalidatesTags: ['HubData'],
    }),
    bulkUpdate: builder.mutation<{ updated: number }, { ids: string[]; status?: string; priority?: boolean }>({
      query: body => ({ url: '/reporting/bulk', method: 'POST', body }),
      invalidatesTags: ['HubData'],
    }),
    getViews: builder.query<{ views: Array<{ id: number; name: string; filters: Record<string, string> }> }, void>({
      query: () => '/reporting/views',
      providesTags: ['HubData'],
    }),
    saveView: builder.mutation<{ view: { id: number; name: string } }, { name: string; filters: Record<string, string> }>({
      query: body => ({ url: '/reporting/views', method: 'POST', body }),
      invalidatesTags: ['HubData'],
    }),
    deleteView: builder.mutation<{ ok: boolean }, number>({
      query: id => ({ url: `/reporting/views/${id}`, method: 'DELETE' }),
      invalidatesTags: ['HubData'],
    }),
    getAudit: builder.query<{ entries: Array<{ id: number; action: string; entity: string | null; entity_id: string | null; detail: unknown; created_at: string; actor: string | null }> }, void>({
      query: () => '/reporting/audit',
      providesTags: ['HubData'],
    }),
    setCheck: builder.mutation<{ ok: boolean }, { key: string; checked: boolean }>({
      query: ({ key, checked }) => ({ url: `/checks/${encodeURIComponent(key)}`, method: 'PUT', body: { checked } }),
      invalidatesTags: ['HubData'],
    }),
    toggleUser: builder.mutation<{ user: TeamUser }, string>({
      query: id => ({ url: `/users/${encodeURIComponent(id)}/active`, method: 'PATCH' }),
      invalidatesTags: ['HubData'],
    }),
    setUserTeam: builder.mutation<{ user: TeamUser }, { id: string; teamId: string | null }>({
      query: ({ id, teamId }) => ({ url: `/users/${encodeURIComponent(id)}/team`, method: 'PATCH', body: { teamId } }),
      invalidatesTags: ['HubData'],
    }),
    getTeams: builder.query<{ teams: Team[] }, void>({
      query: () => '/teams',
      providesTags: ['HubData'],
    }),
    getGroups: builder.query<{ groups: Team[] }, void>({
      query: () => '/groups',
      providesTags: ['HubData'],
    }),
    createGroup: builder.mutation<{ group: Team }, { name: string; visibility: 'open' | 'closed'; description?: string }>({
      query: body => ({ url: '/groups', method: 'POST', body }),
      invalidatesTags: ['HubData'],
    }),
    joinGroup: builder.mutation<{ status: 'active' | 'pending' }, string>({
      query: id => ({ url: `/groups/${encodeURIComponent(id)}/join`, method: 'POST' }),
      invalidatesTags: ['HubData'],
    }),
    getGroupMembers: builder.query<{ members: GroupMember[] }, string>({
      query: id => `/groups/${encodeURIComponent(id)}/members`,
      providesTags: ['HubData'],
    }),
    updateGroup: builder.mutation<{ group: Team }, { id: string; name: string; visibility: 'open' | 'closed'; description?: string }>({
      query: ({ id, ...body }) => ({ url: `/groups/${encodeURIComponent(id)}`, method: 'PATCH', body }),
      invalidatesTags: ['HubData'],
    }),
    updateGroupMember: builder.mutation<{ member: GroupMember }, { id: string; userId: string; status?: string; roleInTeam?: 'owner' | 'member' }>({
      query: ({ id, userId, ...body }) => ({ url: `/groups/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`, method: 'PATCH', body }),
      invalidatesTags: ['HubData'],
    }),
    removeGroupMember: builder.mutation<{ ok: boolean }, { id: string; userId: string }>({
      query: ({ id, userId }) => ({ url: `/groups/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`, method: 'DELETE' }),
      invalidatesTags: ['HubData'],
    }),
    deleteGroup: builder.mutation<{ ok: boolean }, string>({
      query: id => ({ url: `/groups/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: ['HubData'],
    }),
    createTeam: builder.mutation<{ team: Team }, string>({
      query: name => ({ url: '/teams', method: 'POST', body: { name } }),
      invalidatesTags: ['HubData'],
    }),
    deleteTeam: builder.mutation<{ ok: boolean }, string>({
      query: id => ({ url: `/teams/${encodeURIComponent(id)}`, method: 'DELETE' }),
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
  useGetProfileQuery,
  useUpdateProfileMutation,
  useChangeEmailMutation,
  useChangePasswordMutation,
  useUploadAvatarMutation,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useVerifyEmailQuery,
  useResendVerificationMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useMfaSetupMutation,
  useMfaEnableMutation,
  useMfaDisableMutation,
  useMfaVerifyMutation,
  useCreateReportMutation,
  useUpdateStatusMutation,
  useTogglePriorityMutation,
  useUpdateReportDetailsMutation,
  useGetCommentsQuery,
  useAddCommentMutation,
  useRetestMutation,
  useBulkUpdateMutation,
  useGetViewsQuery,
  useSaveViewMutation,
  useDeleteViewMutation,
  useGetAuditQuery,
  useSetCheckMutation,
  useToggleUserMutation,
  useSetUserTeamMutation,
  useGetTeamsQuery,
  useCreateTeamMutation,
  useDeleteTeamMutation,
  useGetGroupsQuery,
  useCreateGroupMutation,
  useJoinGroupMutation,
  useGetGroupMembersQuery,
  useUpdateGroupMutation,
  useUpdateGroupMemberMutation,
  useRemoveGroupMemberMutation,
  useDeleteGroupMutation,
} = cyberGuardApi;
