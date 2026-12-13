import { useMutation } from "@tanstack/react-query";
import { useAuthContext } from "@/context/AuthContext";
import { authService } from "../services/authService";
import type { LoginPayload, RegisterPayload } from "../types";

export function useAuth() {
  return useAuthContext();
}

export function useLoginMutation() {
  const { setSession } = useAuthContext();

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (data) => {
      setSession(data.token, data.user);
    },
  });
}

export function useRegisterMutation() {
  const { setSession } = useAuthContext();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authService.register(payload),
    onSuccess: (data) => {
      setSession(data.token, data.user);
    },
  });
}
