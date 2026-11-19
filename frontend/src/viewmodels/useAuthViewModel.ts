import { useAuth } from "../contexts/AuthContext.js";
import { login, type LoginInput, register, type RegisterInput } from "../services/authApi.js";

export function useAuthViewModel() {
  const { currentUser, accessToken, setAuth, clearAuth } = useAuth();

  const handleRegister = async (registerInput: RegisterInput) => {
    const data = await register(registerInput);
    setAuth(data.user, data.accessToken);
    return data;
  };

  const handleLogin = async (loginInput: LoginInput) => {
    const data = await login(loginInput);
    setAuth(data.user, data.accessToken);
    return data;
  };

  return { currentUser, accessToken, handleRegister, handleLogin, signOut: clearAuth };
}
