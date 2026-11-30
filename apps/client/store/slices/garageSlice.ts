import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import { normalizeGarageData } from "@/lib/api/normalizers";
import { api } from "@/store/api";
import type { VeiculoData } from "@/types/garage";

export interface GarageState {
  garage: VeiculoData | null;
  lastSyncedAt: number | null;
}

const initialState: GarageState = {
  garage: null,
  lastSyncedAt: null,
};

export const garageApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getGarageCurrent: builder.query<VeiculoData, void>({
      query: () => ({
        url: "/garage/current",
        method: "GET",
      }),
      transformResponse: (response: unknown) => normalizeGarageData(response),
      providesTags: ["Garage"],
    }),
    resolveGarage: builder.mutation<VeiculoData, void>({
      query: () => ({
        url: "/garage/resolve",
        method: "POST",
      }),
      transformResponse: (response: unknown) => normalizeGarageData(response),
      invalidatesTags: ["Garage", "ProductionTracking"],
    }),
    linkGaragePurchase: builder.mutation<
      VeiculoData,
      { purchaseId?: string; orderId?: string }
    >({
      query: (body) => ({
        url: "/garage/link",
        method: "POST",
        body,
      }),
      transformResponse: (response: unknown) => normalizeGarageData(response),
      invalidatesTags: ["Garage", "ProductionTracking"],
    }),
  }),
  overrideExisting: false,
});

export const garageSlice = createSlice({
  name: "garage",
  initialState,
  reducers: {
    setGarageData: (state, action: PayloadAction<VeiculoData | null>) => {
      state.garage = action.payload;
      state.lastSyncedAt = action.payload ? Date.now() : null;
    },
    clearGarageData: (state) => {
      state.garage = null;
      state.lastSyncedAt = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(
        garageApi.endpoints.getGarageCurrent.matchFulfilled,
        (state, { payload }) => {
          state.garage = payload;
          state.lastSyncedAt = Date.now();
        },
      )
      .addMatcher(
        garageApi.endpoints.resolveGarage.matchFulfilled,
        (state, { payload }) => {
          state.garage = payload;
          state.lastSyncedAt = Date.now();
        },
      )
      .addMatcher(
        garageApi.endpoints.linkGaragePurchase.matchFulfilled,
        (state, { payload }) => {
          state.garage = payload;
          state.lastSyncedAt = Date.now();
        },
      );
  },
});

export const { setGarageData, clearGarageData } = garageSlice.actions;

export const {
  useGetGarageCurrentQuery,
  useLazyGetGarageCurrentQuery,
  useResolveGarageMutation,
  useLinkGaragePurchaseMutation,
} = garageApi;

export const useGetGarageQuery = useGetGarageCurrentQuery;
export const useLazyGetGarageQuery = useLazyGetGarageCurrentQuery;
export const useGetVeiculoQuery = useGetGarageCurrentQuery;
export const useLazyGetVeiculoQuery = useLazyGetGarageCurrentQuery;

export default garageSlice.reducer;

