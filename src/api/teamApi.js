import api from "./axios";

export const getTeamsByAuction = async (auctionId) => {
  const response = await api.get(`/api/teams/auction/${auctionId}`);
  return response.data;
};

export const getTeam = async (teamId) => {
  const response = await api.get(`/api/teams/${teamId}`);
  return response.data;
};

export const getTeamById = getTeam;

export const createTeam = async (formData) => {
  const response = await api.post("/api/teams", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const updateTeam = async (teamId, formData) => {
  const response = await api.put(`/api/teams/${teamId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const updateTeamStatus = async (teamId, status) => {
  const response = await api.patch(`/api/teams/${teamId}/status`, { status });
  return response.data;
};

export const deleteTeam = async (teamId) => {
  const response = await api.delete(`/api/teams/${teamId}`);
  return response.data;
};

// ---- Excel import / export -------------------------------------------------
export const getTeamImportFormat = async () =>
  (await api.get("/api/teams/import/format")).data;

export const downloadTeamImportTemplate = async () =>
  (await api.get("/api/teams/import/template", { responseType: "blob" })).data;

export const importTeams = async (auctionId, file) => {
  const form = new FormData();
  form.append("auctionId", auctionId);
  form.append("file", file);
  const response = await api.post("/api/teams/import", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });
  return response.data;
};

/** All teams of an auction (+ their squads) as an .xlsx Blob. */
export const exportTeams = async (auctionId) =>
  (await api.get(`/api/teams/export/${auctionId}`, { responseType: "blob", timeout: 60000 })).data;
