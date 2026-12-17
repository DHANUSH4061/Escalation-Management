import api from "./axiosClient";

export const registerUser = (data) => api.post("/api/auth/register", data);
export const loginUser = (data) => api.post("/api/auth/login", data);
export const getMe = (config) => api.get("/api/auth/me", config);
