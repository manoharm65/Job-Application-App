import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    prepareHeaders: (headers, { getState }) => {
      const token = getState()?.auth?.token;
      if (token) headers.set('authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Jobs', 'Applications'],
  endpoints: (builder) => ({
    signup: builder.mutation({
      query: (body) => ({ url: '/auth/signup', method: 'POST', body }),
    }),
    login: builder.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    getJobs: builder.query({
      query: () => '/jobs',
      providesTags: (result) =>
        result?.jobs
          ? [{ type: 'Jobs', id: 'LIST' }, ...result.jobs.map((j) => ({ type: 'Jobs', id: j.id }))]
          : [{ type: 'Jobs', id: 'LIST' }],
    }),
    createJob: builder.mutation({
      query: (body) => ({ url: '/jobs', method: 'POST', body }),
      invalidatesTags: [{ type: 'Jobs', id: 'LIST' }],
    }),
    updateJob: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/jobs/${id}`, method: 'PUT', body }),
      invalidatesTags: (result, error, arg) => [
        { type: 'Jobs', id: 'LIST' },
        { type: 'Jobs', id: arg.id },
      ],
    }),
    deleteJob: builder.mutation({
      query: (id) => ({ url: `/jobs/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Jobs', id: 'LIST' }],
    }),
    applyToJob: builder.mutation({
      query: (jobId) => ({ url: `/jobs/${jobId}/apply`, method: 'POST' }),
      invalidatesTags: [{ type: 'Applications', id: 'LIST' }],
    }),
    getApplications: builder.query({
      query: () => '/applications',
      providesTags: (result) =>
        result?.applications
          ? [
              { type: 'Applications', id: 'LIST' },
              ...result.applications.map((a) => ({ type: 'Applications', id: a.id })),
            ]
          : [{ type: 'Applications', id: 'LIST' }],
    }),

    updateApplication: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/applications/${id}`, method: 'PUT', body }),
      invalidatesTags: (result, error, arg) => [
        { type: 'Applications', id: 'LIST' },
        { type: 'Applications', id: arg.id },
      ],
    }),
  }),
});

export const {
  useSignupMutation,
  useLoginMutation,
  useGetJobsQuery,
  useCreateJobMutation,
  useUpdateJobMutation,
  useDeleteJobMutation,
  useApplyToJobMutation,
  useGetApplicationsQuery,
  useUpdateApplicationMutation,
} = api;
