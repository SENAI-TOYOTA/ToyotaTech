import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SubscriptionOptions } from "@reduxjs/toolkit/query";

import { normalizeProducaoStatus } from "@/lib/api/normalizers";
import { api } from "@/store/api";
import type { ProducaoStatus } from "@/types/tracking";

export const PRODUCTION_POLLING_INTERVAL_MS = 5000;

export interface ProductionTrackingState {
  tracking: ProducaoStatus | null;
  activeVin: string | null;
  pollingInterval: number;
  lastPolledAt: number | null;
}

const initialState: ProductionTrackingState = {
  tracking: null,
  activeVin: null,
  pollingInterval: PRODUCTION_POLLING_INTERVAL_MS,
  lastPolledAt: null,
};

export const productionTrackingApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProducao: builder.query<ProducaoStatus, string>({
      query: (vin) => ({
        url: vin
          ? `/garage/status?chassi=${encodeURIComponent(vin)}`
          : "/garage/status",
        method: "GET",
      }),
      transformResponse: (response: unknown, _meta, vin) =>
        normalizeProducaoStatus(response, vin),
      providesTags: (_result, _error, vin) => [
        { type: "ProductionTracking", id: vin },
        "ProductionTracking",
      ],
    }),

    getGarageStatus: builder.query<ProducaoStatus, void>({
      query: () => ({
        url: "/garage/status",
        method: "GET",
      }),
      transformResponse: (response: unknown) =>
        normalizeProducaoStatus(response),
      providesTags: ["ProductionTracking"],
    }),
  }),
  overrideExisting: false,
});

export interface ProductionPollingOptions extends SubscriptionOptions {
  skip?: boolean;
  refetchOnMountOrArgChange?: boolean | number;
}

export function useGetProducaoQuery(
  vin: string,
  options?: ProductionPollingOptions,
) {
  return productionTrackingApi.useGetProducaoQuery(vin, {
    pollingInterval: 0,
    skipPollingIfUnfocused: true,
    ...options,
  });
}

export function useGetGarageStatusQuery(
  arg?: void,
  options?: ProductionPollingOptions,
) {
  return productionTrackingApi.useGetGarageStatusQuery(arg, {
    pollingInterval: 0,
    skipPollingIfUnfocused: true,
    ...options,
  });
}

export function useGetProducaoStatusQuery(
  vin: string = "9BRB29BE0T0048210",
  options?: ProductionPollingOptions,
) {
  return productionTrackingApi.useGetProducaoQuery(vin, {
    pollingInterval: 0,
    skipPollingIfUnfocused: true,
    ...options,
  });
}

export const {
  useLazyGetProducaoQuery,
  useLazyGetGarageStatusQuery,
} = productionTrackingApi;

export const productionTrackingSlice = createSlice({
  name: "productionTracking",
  initialState,
  reducers: {
    setActiveVin: (state, action: PayloadAction<string | null>) => {
      state.activeVin = action.payload;
    },
    setTrackingStatus: (
      state,
      action: PayloadAction<ProducaoStatus | null>,
    ) => {
      state.tracking = action.payload;
      state.lastPolledAt = action.payload ? Date.now() : null;
    },
    setPollingInterval: (state, action: PayloadAction<number>) => {
      state.pollingInterval = Math.max(action.payload, 1000);
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(
        productionTrackingApi.endpoints.getProducao.matchFulfilled,
        (state, { payload, meta }) => {
          state.tracking = payload;
          state.activeVin = meta.arg.originalArgs;
          state.lastPolledAt = Date.now();
        },
      )
      .addMatcher(
        productionTrackingApi.endpoints.getGarageStatus.matchFulfilled,
        (state, { payload }) => {
          state.tracking = payload;
          state.activeVin =
            payload.vin ?? payload.chassi ?? payload.vehicleId ?? state.activeVin;
          state.lastPolledAt = Date.now();
        },
      );
  },
});

export const { setActiveVin, setTrackingStatus, setPollingInterval } =
  productionTrackingSlice.actions;

export default productionTrackingSlice.reducer;

