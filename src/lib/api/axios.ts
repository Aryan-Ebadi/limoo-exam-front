import axios from "axios";

const clientBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

export const apiClient = axios.create({
  baseURL: clientBaseUrl,
  timeout: 15000,
});
