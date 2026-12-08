import api from "./axios";

export const getPlayersByAuction = async (auctionId) => {
  const response = await api.get(`/api/players/auction/${auctionId}`);
  return response.data;
};

export const getPlayer = async (playerId) => {
  const response = await api.get(`/api/players/${playerId}`);
  return response.data;
};

export const getPlayerById = getPlayer;

export const createPlayer = async (formData) => {
  const response = await api.post("/api/players", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const updatePlayer = async (playerId, formData) => {
  const response = await api.put(`/api/players/${playerId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const updatePlayerStatus = async (playerId, status) => {
  const response = await api.patch(`/api/players/${playerId}/status`, {
    status,
  });
  return response.data;
};

export const deletePlayer = async (playerId) => {
  const response = await api.delete(`/api/players/${playerId}`);
  return response.data;
};

// ---- Excel import -------------------------------------------------------
export const getImportFormat = async () =>
  (await api.get("/api/players/import/format")).data;

export const downloadImportTemplate = async () => {
  const response = await api.get("/api/players/import/template", {
    responseType: "blob",
  });
  return response.data;
};

export const importPlayers = async (auctionId, file) => {
  const form = new FormData();
  form.append("auctionId", auctionId);
  form.append("file", file);
  const response = await api.post("/api/players/import", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });
  return response.data;
};

/** Players of an auction as an .xlsx Blob. Filters are the same as the list screen. */
export const exportPlayers = async (auctionId, { status, source, search } = {}) =>
  (
    await api.get(`/api/players/export/${auctionId}`, {
      params: { status: status || undefined, source: source || undefined, search: search || undefined },
      responseType: "blob",
      timeout: 60000,
    })
  ).data;
