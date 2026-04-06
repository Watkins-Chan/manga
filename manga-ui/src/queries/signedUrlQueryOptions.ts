/** Dùng khi response có URL tài nguyên ký thời hạn (ảnh chapter, bìa, v.v.) */
export const signedAssetQueryOptions = {
  staleTime: 90_000,
  refetchOnWindowFocus: true as const,
  refetchOnReconnect: true as const,
};
