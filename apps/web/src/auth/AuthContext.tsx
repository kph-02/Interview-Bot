import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { AuthUser, Login, Signup } from "@interview-bot/shared";
import { getMe, login, logout, signup } from "../lib/api";

export const ME_QUERY_KEY = ["auth", "me"] as const;

/** Underlying React Query for the current session user (null when logged out). */
export function useMe(): UseQueryResult<AuthUser | null> {
  return useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: getMe,
    retry: false,
    staleTime: 60 * 1000,
  });
}

export type AuthState = {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
};

/** Ergonomic accessor for auth state used throughout the app. */
export function useAuth(): AuthState {
  const { data, isLoading } = useMe();
  const user = data ?? null;
  return {
    user,
    isLoading,
    isAuthenticated: user !== null,
  };
}

export function useLogin(): UseMutationResult<AuthUser, Error, Login> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (user) => {
      queryClient.setQueryData(ME_QUERY_KEY, user);
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}

export function useSignup(): UseMutationResult<AuthUser, Error, Signup> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signup,
    onSuccess: (user) => {
      queryClient.setQueryData(ME_QUERY_KEY, user);
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}

export function useLogout(): UseMutationResult<void, Error, void> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(ME_QUERY_KEY, null);
      // Drop any per-user cached data so the next user starts clean.
      queryClient.removeQueries({ queryKey: ["billing"] });
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}
