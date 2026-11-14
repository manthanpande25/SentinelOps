
import api from "../services/api";
import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";
import { connectSocket } from "../services/socket";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("sentinel_token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user);
      } catch (error) {
        localStorage.removeItem("sentinel_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("sentinel_token");

    if (!user || !token) {
      setSocket(null);
      return;
    }

    const socketConnection = connectSocket(token);
    setSocket(socketConnection);

    return () => {
      socketConnection.disconnect();
    };
  }, [user]);

  const login = async (email, password) => {
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email,
        password
      });

      const { token, user } = response.data;

      localStorage.setItem("sentinel_token", token);
      setUser(user);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || "Login failed."
      };
    } finally {
      setLoading(false);
    }
  };

  const signup = async (name, email, password) => {
    setLoading(true);

    try {
      const response = await api.post("/auth/register", {
        name,
        email,
        password
      });

      const { token, user } = response.data;

      localStorage.setItem("sentinel_token", token);
      setUser(user);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || "Signup failed."
      };
    } finally {
      setLoading(false);
    }
  };

  const updateUser = (updatedUser) => {
    setUser((previous) => ({
      ...previous,
      ...updatedUser
    }));
  };

  const logout = () => {
    localStorage.removeItem("sentinel_token");
    setUser(null);
    setSocket(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        socket,
        login,
        signup,
        logout,
        updateUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
