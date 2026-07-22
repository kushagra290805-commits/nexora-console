import { apiClient } from '../api/client';

export const userService = {
  getUsers: () => apiClient.get('/users').then((r) => r.data),
  unlockUser: (id: number) => apiClient.post(`/users/${id}/unlock`).then((r) => r.data),
};
