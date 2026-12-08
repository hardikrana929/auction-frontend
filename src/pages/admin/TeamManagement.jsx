import GlassSelect from "../../components/GlassSelect";
import { useConfirmDialog } from "../../context/ConfirmDialogContext";
import { useEffect, useMemo, useState } from "react";
import { FiDownload, FiFileText, FiPlus, FiRefreshCw, FiSearch, FiUploadCloud, FiUsers } from "react-icons/fi";
import toast from "react-hot-toast";
import { getAuctions } from "../../api/auctionApi";
import {
  createTeam,
  deleteTeam,
  exportTeams,
  getTeamsByAuction,
  updateTeam,
  updateTeamStatus,
} from "../../api/teamApi";
import TeamCard from "../../components/team/TeamCard";
import { TeamFormatModal, TeamImportModal } from "../../components/team/TeamImport";
import { saveBlob } from "../../utils/download";
import TeamForm from "../../components/team/TeamForm";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import LoadingScreen from "../../components/LoadingScreen";
import Pagination from "../../components/Pagination";
import usePagination from "../../hooks/usePagination";

export default function TeamManagement() {
  const { confirm } = useConfirmDialog();
  const [auctions, setAuctions] = useState([]);
  const [auctionId, setAuctionId] = useState("");
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [formatOpen, setFormatOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadAuctions = async () => {
    try {
      const result = await getAuctions();
      const list = result.auctions || [];
      setAuctions(list);
      if (!auctionId && list.length) setAuctionId(list[0]._id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load auctions.");
    }
  };

  const loadTeams = async (id = auctionId) => {
    if (!id) {
      setTeams([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await getTeamsByAuction(id);
      setTeams(result.teams || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load teams.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuctions();
  }, []);

  const exportToExcel = async () => {
    if (!auctionId) return;
    setExporting(true);
    try {
      const blob = await exportTeams(auctionId);
      const name = (auctions.find((a) => a._id === auctionId)?.name || "auction").replace(/[^a-z0-9]+/gi, "-");
      saveBlob(blob, `${name}-teams.xlsx`);
      toast.success("Teams exported.");
    } catch (e) {
      toast.error(e.response?.status === 403 ? "You cannot export this auction." : "Unable to export the teams.");
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    loadTeams();
  }, [auctionId]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return teams;
    return teams.filter(
      (team) =>
        team.name?.toLowerCase().includes(query) ||
        team.ownerName?.toLowerCase().includes(query),
    );
  }, [teams, search]);

  const pager = usePagination(filtered, {
    initialPageSize: 6,
    resetKey: [auctionId, search],
  });

  const saveTeam = async (formData) => {
    setActionLoading(true);
    try {
      const result = editing
        ? await updateTeam(editing._id, formData)
        : await createTeam(formData);

      toast.success(result.message || "Team saved successfully.");
      setShowForm(false);
      setEditing(null);
      await loadTeams();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to save team.");
    } finally {
      setActionLoading(false);
    }
  };

  const toggleStatus = async (team) => {
    const next = team.status === "active" ? "inactive" : "active";
    const ok = await confirm({
      title: `Mark team ${next}?`,
      message: `${team.name} will be set to ${next}.`,
      confirmText: "Confirm",
      tone: next === "inactive" ? "danger" : "primary",
    });
    if (!ok) return;

    try {
      const result = await updateTeamStatus(team._id, next);
      toast.success(result.message || "Team status updated.");
      await loadTeams();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Unable to update team status.",
      );
    }
  };

  const remove = async (team) => {
    const ok = await confirm({
      title: "Delete team?",
      message: `${team.name} will be permanently deleted. This cannot be undone.`,
      confirmText: "Delete team",
    });
    if (!ok) return;

    try {
      const result = await deleteTeam(team._id);
      toast.success(result.message || "Team deleted.");
      await loadTeams();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to delete team.");
    }
  };

  if (showForm) {
    return (
      <section className="page-container">
        <div className="mb-6">
          <p className="eyebrow">Administration</p>
          <h1 className="page-title">
            {editing ? "Edit Team" : "Create Team"}
          </h1>
          <p className="page-subtitle">
            Manage the team identity and ownership. Purse values remain
            backend-controlled.
          </p>
        </div>
        <div className="surface-card p-5 sm:p-7">
          <TeamForm
            auctions={auctions}
            defaultAuctionId={auctionId}
            team={editing}
            loading={actionLoading}
            onSubmit={saveTeam}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
          />
        </div>
      </section>
    );
  }

  return (
    <section className="page-container">
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="eyebrow">Administration</p>
          <h1 className="page-title">Team Management</h1>
          <p className="page-subtitle">
            Create, review and manage teams registered for each auction.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="secondary-btn w-full sm:w-fit"
            onClick={() => setFormatOpen(true)}
            title="See which columns the Excel file needs"
          >
            <FiFileText /> File format
          </button>
          <button
            className="secondary-btn w-full sm:w-fit"
            onClick={() => setImportOpen(true)}
            disabled={!auctionId}
            title="Add many teams at once from an Excel file"
          >
            <FiUploadCloud /> Import team
          </button>
          <button
            className="secondary-btn w-full sm:w-fit"
            onClick={exportToExcel}
            disabled={!auctionId || exporting}
            title="Download the teams and their squads as an Excel file"
          >
            <FiDownload /> {exporting ? "Exporting…" : "Export"}
          </button>
          <button
            className="primary-btn w-full sm:w-fit"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            <FiPlus /> Create team
          </button>
        </div>
      </div>

      {formatOpen && <TeamFormatModal onClose={() => setFormatOpen(false)} />}
      {importOpen && auctionId && (
        <TeamImportModal
          auction={auctions.find((a) => a._id === auctionId) || { _id: auctionId, name: "Auction" }}
          onClose={() => setImportOpen(false)}
          onImported={() => loadTeams()}
        />
      )}

      <div className="surface-card mb-6 grid gap-4 p-4 lg:grid-cols-[minmax(220px,1fr)_minmax(220px,1fr)_auto]">
        <div>
          <label className="label">Auction</label>
          <GlassSelect
            ariaLabel="Auction"
            value={auctionId}
            onChange={setAuctionId}
            placeholder="Select auction"
            options={auctions.map((auction) => ({
              value: auction._id,
              label: auction.name,
            }))}
          />
        </div>
        <div>
          <label className="label">Search teams</label>
          <div className="relative">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              className="input pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Team or owner"
            />
          </div>
        </div>
        <button className="secondary-btn self-end" onClick={() => loadTeams()}>
          <FiRefreshCw /> Refresh
        </button>
      </div>

      {error ? (
        <ErrorState
          title="Unable to load teams"
          message={error}
          onRetry={() => loadTeams()}
        />
      ) : loading ? (
        <LoadingScreen />
      ) : !auctionId ? (
        <EmptyState
          icon={<FiUsers />}
          title="Select an auction"
          description="Choose an auction to view its teams."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FiUsers />}
          title={search ? "No matching teams" : "No teams yet"}
          description={
            search
              ? "Try another search term."
              : "Create the first team for this auction."
          }
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {pager.pageItems.map((team) => (
              <TeamCard
                key={team._id}
                team={team}
                onView={setSelected}
                onEdit={(item) => {
                  setEditing(item);
                  setShowForm(true);
                }}
                onToggleStatus={toggleStatus}
                onDelete={remove}
              />
            ))}
          </div>
          <Pagination
            {...pager}
            onPageChange={pager.setPage}
            onPageSizeChange={pager.setPageSize}
            pageSizeOptions={[6, 12, 24, 48]}
            label="teams"
          />
        </>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white/55 backdrop-blur-xl p-6 dark:bg-slate-900/45 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <p className="eyebrow">Team details</p>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                  {selected.name}
                </h2>
              </div>
              <button
                className="secondary-btn"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <Detail label="Owner" value={selected.ownerName} />
              <Detail
                label="Owner User ID"
                value={selected.owner?._id || selected.owner || "—"}
                mono
              />
              <Detail label="Auction" value={selected.auction?.name || "—"} />
              <Detail label="Status" value={selected.status} />
              <Detail label="Owner email" value={selected.ownerEmail || selected.owner?.email || "—"} />
              <Detail label="Total budget" value={selected.totalBudget} />
              <Detail
                label="Remaining budget"
                value={selected.remainingBudget}
              />
              <Detail
                label="Players"
                value={
                  Array.isArray(selected.players) ? selected.players.length : 0
                }
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Detail({ label, value, mono }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl bg-white/40 p-3 dark:bg-white/[0.05]">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span
        className={`max-w-[65%] break-all text-right font-semibold text-slate-900 dark:text-white ${mono ? "font-mono text-xs" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}
