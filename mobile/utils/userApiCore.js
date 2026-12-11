export const createUserApi = ({ api, getCurrentUser }) => {
  const resolveUserId = async (id) => {
    if (id !== undefined && id !== null && id !== "") {
      return id;
    }

    const user = await getCurrentUser();
    if (!user?.id) {
      throw new Error("Usuário local não encontrado.");
    }

    return user.id;
  };

  return {
    getUser: async (id) => {
      const userId = await resolveUserId(id);
      const response = await api.get(`/producer/${encodeURIComponent(userId)}`);
      return response?.data ?? response;
    },

    updateUser: async (data, id) => {
      const userId = await resolveUserId(id);
      return api.put(`/producer/${encodeURIComponent(userId)}`, data);
    },
  };
};
