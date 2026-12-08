import GlassSelect from "../../components/GlassSelect";
import { useConfirmDialog } from "../../context/ConfirmDialogContext";
import { useEffect, useMemo, useState } from "react";
import {
  FiDownload,
  FiFileText,
  FiLink,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiUploadCloud,
  FiUser,
} from "react-icons/fi";
import toast from "react-hot-toast";
import { getAuctions } from "../../api/auctionApi";
import { exportPlayers } from "../../api/playerApi";
import { saveBlob } from "../../utils/download";
import { getTeamsByAuction } from "../../api/teamApi";
import {
  PlayerFormatModal,
  PlayerImportModal,
} from "../../components/player/PlayerImport";
import {
  createPlayer,
  deletePlayer,
  getPlayersByAuction,
  updatePlayer,
  updatePlayerStatus,
} from "../../api/playerApi";
import PlayerCard from "../../components/player/PlayerCard";
import PlayerForm from "../../components/player/PlayerForm";
import LoadingScreen from "../../components/LoadingScreen";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import Pagination from "../../components/Pagination";
import PlayerRegistrationLinkModal from "../../components/auction/PlayerRegistrationLinkModal";
import usePagination from "../../hooks/usePagination";

export default function PlayerManagement() {
  const { confirm, select } = useConfirmDialog();
  const [auctions, setAuctions] = useState([]);
  const [auctionId, setAuctionId] = useState("");
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [teams, setTeams] = useState([]);
  const [formatOpen, setFormatOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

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

  const loadPlayers = async (id = auctionId) => {
    if (!id) {
      setPlayers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await getPlayersByAuction(id);
      setPlayers(result.players || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load players.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuctions();
  }, []);
  // Exports what the screen shows: the same auction, status, source and search.
  const exportToExcel = async () => {
    if (!auctionId) return;
    setExporting(true);
    try {
      const blob = await exportPlayers(auctionId, { status, source, search: search.trim() });
      const name = (auctions.find((a) => a._id === auctionId)?.name || "auction").replace(/[^a-z0-9]+/gi, "-");
      saveBlob(blob, `${name}-players.xlsx`);
      toast.success("Players exported.");
    } catch (e) {
      toast.error(e.response?.status === 403 ? "You cannot export this auction." : "Unable to export the players.");
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    loadPlayers();
    // Teams of this auction fill the "Team" dropdown of the edit-player form.
    if (auctionId)
      getTeamsByAuction(auctionId)
        .then((r) => setTeams(r.teams || []))
        .catch(() => setTeams([]));
    else setTeams([]);
  }, [auctionId]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return players.filter((player) => {
      const matchesSearch =
        !query ||
        `${player.fullName} ${player.lastName}`.toLowerCase().includes(query) ||
        player.role?.toLowerCase().includes(query) ||
        player.villageTown?.toLowerCase().includes(query);
      const matchesSource =
        !source || (player.registrationSource || "admin") === source;
      return (
        matchesSearch && matchesSource && (!status || player.status === status)
      );
    });
  }, [players, search, status, source]);

  const pager = usePagination(filtered, {
    initialPageSize: 12,
    resetKey: [auctionId, search, status, source],
  });

  const save = async (data) => {
    setSaving(true);
    try {
      const result = editing
        ? await updatePlayer(editing._id, data)
        : await createPlayer(data);
      toast.success(result.message || "Player saved successfully.");
      setShowForm(false);
      setEditing(null);
      await loadPlayers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to save player.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (player) => {
    // Only these can be set by hand. "sold" comes from Buy Player; icon players /
    // team owners ("retained") are set with the Player type dropdown.
    const statuses = ["available", "unsold"];
    const next = await select({
      title: "Change player status",
      message: `Select a new status for ${player.fullName}.`,
      value: player.status,
      confirmText: "Update status",
      options: statuses.map((s) => ({
        value: s,
        label: s.charAt(0).toUpperCase() + s.slice(1),
      })),
    });
    if (!next || next === player.status) return;

    try {
      const result = await updatePlayerStatus(player._id, next);
      toast.success(result.message || "Player status updated.");
      await loadPlayers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update status.");
    }
  };

  const remove = async (player) => {
    const ok = await confirm({
      title: "Delete player?",
      message: `${player.fullName} ${player.lastName} will be permanently deleted. This cannot be undone.`,
      confirmText: "Delete player",
    });
    if (!ok) return;

    try {
      const result = await deletePlayer(player._id);
      toast.success(result.message || "Player deleted.");
      await loadPlayers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to delete player.");
    }
  };

  if (showForm) {
    return (
      <section className="page-container">
        <div className="mb-6">
          <p className="eyebrow">Administration</p>
          <h1 className="page-title">
            {editing ? "Edit Player" : "Create Player"}
          </h1>
          <p className="page-subtitle">
            Maintain player registration information before the auction starts.
          </p>
        </div>
        <div className="surface-card p-5 sm:p-7">
          <PlayerForm
            auctions={auctions}
            teams={teams}
            defaultAuctionId={auctionId}
            player={editing}
            loading={saving}
            onSubmit={save}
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
          <h1 className="page-title">Player Management</h1>
          <p className="page-subtitle">
            Manage registered cricket players for each auction.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            className="secondary-btn w-full sm:w-fit"
            onClick={() => setLinkOpen(true)}
            disabled={!auctionId}
            title="Let players register themselves with a shareable link"
          >
            <FiLink /> Registration link
          </button>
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
            title="Add many players at once from an Excel file"
          >
            <FiUploadCloud /> Import player
          </button>
          <button
            className="secondary-btn w-full sm:w-fit"
            onClick={exportToExcel}
            disabled={!auctionId || exporting}
            title="Download the players shown here as an Excel file"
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
            <FiPlus /> Create player
          </button>
        </div>
      </div>

      <div className="surface-card mb-6 grid gap-4 p-4 lg:grid-cols-[minmax(200px,1fr)_minmax(170px,1fr)_minmax(150px,auto)_minmax(170px,auto)_auto]">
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
          <label className="label">Search</label>
          <div className="relative">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              className="input pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, role, town"
            />
          </div>
        </div>
        <div>
          <label className="label">Status</label>
          <GlassSelect
            ariaLabel="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "", label: "All statuses" },
              { value: "available", label: "Available" },
              { value: "auctioning", label: "Auctioning" },
              { value: "sold", label: "Sold" },
              { value: "unsold", label: "Unsold" },
              { value: "retained", label: "Icon / owner" },
            ]}
          />
        </div>
        <div>
          <label className="label">Source</label>
          <GlassSelect
            ariaLabel="Source"
            value={source}
            onChange={setSource}
            options={[
              { value: "", label: "All sources" },
              { value: "admin", label: "Added by admin" },
              { value: "self_registered", label: "Self-registered" },
            ]}
          />
        </div>
        <button
          className="secondary-btn self-end"
          onClick={() => loadPlayers()}
        >
          <FiRefreshCw /> Refresh
        </button>
      </div>

      {error ? (
        <ErrorState
          title="Unable to load players"
          message={error}
          onRetry={() => loadPlayers()}
        />
      ) : loading ? (
        <LoadingScreen />
      ) : !auctionId ? (
        <EmptyState
          icon={<FiUser />}
          title="Select an auction"
          description="Choose an auction to view its players."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FiUser />}
          title="No players found"
          description="Try another filter or create a player."
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {pager.pageItems.map((player) => (
              <PlayerCard
                key={player._id}
                player={player}
                onView={setSelected}
                onEdit={(item) => {
                  setEditing(item);
                  setShowForm(true);
                }}
                onStatus={changeStatus}
                onDelete={remove}
              />
            ))}
          </div>
          <Pagination
            {...pager}
            onPageChange={pager.setPage}
            onPageSizeChange={pager.setPageSize}
            label="players"
          />
        </>
      )}

      {formatOpen && <PlayerFormatModal onClose={() => setFormatOpen(false)} />}
      {importOpen && auctionId && (
        <PlayerImportModal
          auction={
            auctions.find((a) => a._id === auctionId) || {
              _id: auctionId,
              name: "Auction",
            }
          }
          onClose={() => setImportOpen(false)}
          onImported={() => loadPlayers()}
        />
      )}

      {linkOpen && auctionId && (
        <PlayerRegistrationLinkModal
          auction={
            auctions.find((a) => a._id === auctionId) || {
              _id: auctionId,
              name: "Auction",
            }
          }
          onClose={() => {
            setLinkOpen(false);
            loadPlayers();
          }}
        />
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white/55 backdrop-blur-xl p-6 dark:bg-slate-900/45 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="h-40 w-full overflow-hidden rounded-2xl bg-slate-900/5 sm:h-40 sm:w-40 dark:bg-white/10">
                {selected.photo?.url ? (
                  <img
                    src={selected.photo.url}
                    alt={selected.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">Player details</p>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                      {selected.fullName} {selected.lastName}
                    </h2>
                  </div>
                  <button
                    className="secondary-btn"
                    onClick={() => setSelected(null)}
                  >
                    Close
                  </button>
                </div>
                <p className="mt-1 text-slate-500 dark:text-slate-400">
                  {selected.role} · {selected.villageTown}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Info label="Age" value={selected.age || "—"} />
                  <Info
                    label="Experience"
                    value={`${selected.experience || 0} years`}
                  />
                  <Info label="Opening bid" value={money(selected.basePrice)} />
                  <Info
                    label="Current bid"
                    value={money(selected.currentBid)}
                  />
                  <Info label="Status" value={selected.status} />
                  <Info
                    label="Auction order"
                    value={selected.auctionOrder ?? 0}
                  />
                </div>
              </div>
            </div>
            {selected.bio && (
              <p className="mt-5 rounded-xl bg-white/40 p-4 text-sm text-slate-600 dark:bg-white/[0.05] dark:text-slate-300">
                {selected.bio}
              </p>
            )}
            {selected.customFields?.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
                  Registration answers
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {selected.customFields.map((item) => (
                    <Info key={item.label} label={item.label} value={item.value} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl bg-white/40 p-3 dark:bg-white/[0.05]">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-bold text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}
