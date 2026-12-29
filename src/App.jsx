import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessTimeRounded,
  AddRounded,
  AppsRounded,
  AudioFileRounded,
  CheckCircleRounded,
  CloseRounded,
  CloudDoneRounded,
  CodeRounded,
  CreateNewFolderRounded,
  DeleteOutlineRounded,
  DescriptionRounded,
  DownloadRounded,
  DriveFileRenameOutlineRounded,
  FavoriteBorderRounded,
  FavoriteRounded,
  FolderOpenRounded,
  FolderRounded,
  GridViewRounded,
  ImageRounded,
  InsertDriveFileRounded,
  InfoOutlined,
  MoreHorizRounded,
  PictureAsPdfRounded,
  SearchRounded,
  ShieldOutlined,
  StorageRounded,
  TableRowsRounded,
  UploadFileRounded,
  VideoFileRounded
} from "@mui/icons-material";
import {
  Alert,
  AppBar,
  Avatar,
  Breadcrumbs,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  LinearProgress,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Toolbar,
  Tooltip,
  Typography
} from "@mui/material";
import { getAllEntries, removeEntry, saveEntry } from "./storage.js";

const DRAWER_WIDTH = 252;

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `file-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatBytes(bytes = 0) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, index)).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function getFileVisual(entry) {
  if (entry.type === "folder") return { Icon: FolderRounded, color: "#e4a83a", background: "#fff6df", label: "Folder" };
  const mime = entry.mimeType || "";
  const extension = entry.name.split(".").pop()?.toLowerCase() || "";
  if (mime.startsWith("image/")) return { Icon: ImageRounded, color: "#d36d9d", background: "#fff0f6", label: "Image" };
  if (mime === "application/pdf" || extension === "pdf") return { Icon: PictureAsPdfRounded, color: "#d65d68", background: "#fff0f0", label: "PDF" };
  if (mime.startsWith("video/")) return { Icon: VideoFileRounded, color: "#7867c8", background: "#f2efff", label: "Video" };
  if (mime.startsWith("audio/")) return { Icon: AudioFileRounded, color: "#299c91", background: "#e9faf7", label: "Audio" };
  if (["js", "jsx", "ts", "tsx", "html", "css", "json", "py", "md"].includes(extension)) return { Icon: CodeRounded, color: "#5c78c9", background: "#edf2ff", label: "Code" };
  if (["doc", "docx", "txt", "rtf"].includes(extension)) return { Icon: DescriptionRounded, color: "#4e83c4", background: "#edf5ff", label: "Document" };
  return { Icon: InsertDriveFileRounded, color: "#7e879b", background: "#f0f2f7", label: "File" };
}

function getInitials(name = "My files") {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "MF";
}

export default function App() {
  const [entries, setEntries] = useState([]);
  const [isReady, setIsReady] = useState(false);
  const [activeNav, setActiveNav] = useState("all");
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [layout, setLayout] = useState("grid");
  const [dialog, setDialog] = useState({ type: "", entry: null });
  const [nameDraft, setNameDraft] = useState("");
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuEntry, setMenuEntry] = useState(null);
  const [previewEntry, setPreviewEntry] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [notice, setNotice] = useState({ open: false, message: "", severity: "success" });
  const [storageEstimate, setStorageEstimate] = useState({ quota: 0, usage: 0 });
  const uploadInputRef = useRef(null);
  const folderInputRef = useRef(null);

  const refresh = async () => {
    const nextEntries = await getAllEntries();
    setEntries(nextEntries);
    if (navigator.storage?.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        setStorageEstimate({ quota: estimate.quota || 0, usage: estimate.usage || 0 });
      } catch {
        // Storage estimates are optional; file operations still work without them.
      }
    }
    setIsReady(true);
  };

  useEffect(() => {
    refresh().catch((error) => {
      setNotice({ open: true, message: error.message || "Unable to open local storage.", severity: "error" });
      setIsReady(true);
    });
  }, []);

  useEffect(() => {
    if (!previewEntry?.blob) {
      setPreviewUrl("");
      setPreviewText("");
      return undefined;
    }
    const url = URL.createObjectURL(previewEntry.blob);
    setPreviewUrl(url);
    const mime = previewEntry.mimeType || "";
    const extension = previewEntry.name.split(".").pop()?.toLowerCase();
    if (mime.startsWith("text/") || ["json", "js", "jsx", "ts", "tsx", "css", "html", "md", "csv", "xml", "yaml", "yml"].includes(extension)) {
      previewEntry.blob.text().then(setPreviewText).catch(() => setPreviewText("This file could not be displayed as text."));
    } else {
      setPreviewText("");
    }
    return () => URL.revokeObjectURL(url);
  }, [previewEntry]);

  const entriesById = useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries]);
  const fileEntries = useMemo(() => entries.filter((entry) => entry.type === "file"), [entries]);
  const usedBytes = fileEntries.reduce((sum, entry) => sum + (entry.size || 0), 0);
  const storageLimit = storageEstimate.quota || 1024 * 1024 * 1024;
  const storagePercent = Math.min(100, (usedBytes / storageLimit) * 100);

  const currentFolder = currentFolderId ? entriesById.get(currentFolderId) : null;
  const breadcrumbs = useMemo(() => {
    const trail = [];
    let cursor = currentFolder;
    while (cursor) {
      trail.unshift(cursor);
      cursor = cursor.parentId ? entriesById.get(cursor.parentId) : null;
    }
    return trail;
  }, [currentFolder, entriesById]);

  const visibleEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    let result = entries.filter((entry) => {
      if (activeNav === "starred" && !entry.favorite) return false;
      if (activeNav === "recent" && entry.type !== "file") return false;
      if (query) return entry.name.toLowerCase().includes(query);
      if (activeNav === "all") return (entry.parentId || null) === currentFolderId;
      return true;
    });

    result.sort((a, b) => {
      if (sortBy === "size") return (b.size || 0) - (a.size || 0);
      if (sortBy === "modified" || (activeNav === "recent" && sortBy === "name")) return new Date(b.modifiedAt || 0) - new Date(a.modifiedAt || 0);
      if (a.type !== b.type) return a.type === "folder" ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    });
    if (activeNav === "recent") result = result.slice(0, 30);
    return result;
  }, [entries, activeNav, currentFolderId, search, sortBy]);

  const notify = (message, severity = "success") => setNotice({ open: true, message, severity });

  const navigate = (section) => {
    setActiveNav(section);
    setCurrentFolderId(null);
    setSearch("");
  };

  const openFolder = (folder) => {
    setActiveNav("all");
    setCurrentFolderId(folder.id);
    setSearch("");
  };

  const ensureFolder = async (name, parentId, lookup) => {
    const key = `${parentId || "root"}::${name}`;
    if (lookup.has(key)) return lookup.get(key).id;
    const folder = {
      id: makeId(),
      name,
      type: "folder",
      parentId: parentId || null,
      size: 0,
      mimeType: "",
      favorite: false,
      createdAt: new Date().toISOString(),
      modifiedAt: new Date().toISOString()
    };
    await saveEntry(folder);
    lookup.set(key, folder);
    return folder.id;
  };

  const addFiles = async (records, preservePaths = false) => {
    if (!records?.length) return;
    const lookup = new Map(entries.filter((entry) => entry.type === "folder").map((entry) => [`${entry.parentId || "root"}::${entry.name}`, entry]));
    let added = 0;
    for (const record of records) {
      const file = record.file || record;
      if (!(file instanceof Blob)) continue;
      const relative = preservePaths ? (record.relativePath || file.webkitRelativePath || file.name) : file.name;
      const segments = String(relative).split("/").filter(Boolean);
      const fileName = segments.pop() || file.name || "Untitled";
      let parentId = preservePaths ? null : currentFolderId;
      for (const segment of segments) parentId = await ensureFolder(segment, parentId, lookup);
      const entry = {
        id: makeId(),
        name: fileName,
        type: "file",
        parentId: parentId || null,
        blob: file,
        size: file.size || 0,
        mimeType: file.type || "",
        favorite: false,
        createdAt: new Date().toISOString(),
        modifiedAt: file.lastModified ? new Date(file.lastModified).toISOString() : new Date().toISOString()
      };
      await saveEntry(entry);
      added += 1;
    }
    await refresh();
    notify(`${added} ${added === 1 ? "file" : "files"} added to your library`);
  };

  const onUploadChange = async (event, preservePaths = false) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    try {
      await addFiles(files.map((file) => ({ file, relativePath: file.webkitRelativePath || file.name })), preservePaths);
    } catch (error) {
      notify(error.message || "Some files could not be saved. Check this site's available storage.", "error");
    }
  };

  const importFolder = async () => {
    if (window.showDirectoryPicker) {
      try {
        const directory = await window.showDirectoryPicker({ mode: "read" });
        const records = [];
        const walk = async (handle, parentPath) => {
          for await (const [name, child] of handle.entries()) {
            const path = parentPath ? `${parentPath}/${name}` : name;
            if (child.kind === "directory") {
              await walk(child, path);
            } else {
              records.push({ file: await child.getFile(), relativePath: path });
            }
          }
        };
        await walk(directory, directory.name);
        await addFiles(records, true);
      } catch (error) {
        if (error?.name !== "AbortError") notify(error.message || "Could not import that folder.", "error");
      }
    } else {
      folderInputRef.current?.click();
    }
  };

  const createFolder = async () => {
    const name = nameDraft.trim();
    if (!name) return;
    try {
      await saveEntry({
        id: makeId(),
        name,
        type: "folder",
        parentId: currentFolderId,
        size: 0,
        mimeType: "",
        favorite: false,
        createdAt: new Date().toISOString(),
        modifiedAt: new Date().toISOString()
      });
      await refresh();
      setDialog({ type: "", entry: null });
      setNameDraft("");
      notify(`Folder “${name}” created`);
    } catch (error) {
      notify(error.message || "Could not create the folder.", "error");
    }
  };

  const startRename = (entry) => {
    setMenuAnchor(null);
    setNameDraft(entry?.name || "");
    setDialog({ type: "rename", entry });
  };

  const renameEntry = async () => {
    const name = nameDraft.trim();
    if (!name || !dialog.entry) return;
    try {
      await saveEntry({ ...dialog.entry, name, modifiedAt: new Date().toISOString() });
      await refresh();
      setDialog({ type: "", entry: null });
      notify("Name updated");
    } catch (error) {
      notify(error.message || "Could not rename this item.", "error");
    }
  };

  const deleteEntry = async () => {
    const target = dialog.entry;
    if (!target) return;
    try {
      const ids = new Set([target.id]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const entry of entries) {
          if (entry.type === "folder" && entry.parentId && ids.has(entry.parentId) && !ids.has(entry.id)) {
            ids.add(entry.id);
            changed = true;
          }
        }
      }
      await Promise.all([...ids].map((id) => removeEntry(id)));
      if (currentFolderId && ids.has(currentFolderId)) setCurrentFolderId(null);
      if (previewEntry && ids.has(previewEntry.id)) setPreviewEntry(null);
      await refresh();
      setDialog({ type: "", entry: null });
      notify("Item deleted");
    } catch (error) {
      notify(error.message || "Could not delete this item.", "error");
    }
  };

  const toggleFavorite = async (entry) => {
    setMenuAnchor(null);
    try {
      await saveEntry({ ...entry, favorite: !entry.favorite });
      await refresh();
      notify(entry.favorite ? "Removed from starred" : "Added to starred");
    } catch (error) {
      notify(error.message || "Could not update favorite.", "error");
    }
  };

  const downloadEntry = (entry) => {
    if (!entry?.blob) return;
    const url = URL.createObjectURL(entry.blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = entry.name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMenuAnchor(null);
  };

  const openEntry = (entry) => {
    if (entry.type === "folder") openFolder(entry);
    else setPreviewEntry(entry);
  };

  const openMenu = (event, entry) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setMenuEntry(entry);
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    const files = Array.from(event.dataTransfer?.files || []);
    if (files.length) {
      try {
        await addFiles(files.map((file) => ({ file, relativePath: file.name })), false);
      } catch (error) {
        notify(error.message || "Could not add the dropped files.", "error");
      }
    }
  };

  const pageTitle = activeNav === "recent" ? "Recent files" : activeNav === "starred" ? "Starred" : currentFolder?.name || "My files";
  const pageSubtitle = activeNav === "recent"
    ? "Pick up where you left off."
    : activeNav === "starred"
      ? "Your favorite files and folders, all together."
      : "A quiet place for everything you want to keep.";

  const renderEntry = (entry) => {
    const visual = getFileVisual(entry);
    const Icon = visual.Icon;
    const isFolder = entry.type === "folder";
    return (
      <Card
        key={entry.id}
        variant="outlined"
        onDoubleClick={() => openEntry(entry)}
        sx={{
          height: "100%",
          borderColor: "#e9ecf4",
          transition: "border-color .15s ease, transform .15s ease, box-shadow .15s ease",
          "&:hover": { borderColor: "#cbd2f5", boxShadow: "0 8px 24px rgba(42,54,105,.07)", transform: "translateY(-1px)" },
          cursor: "default"
        }}
      >
        <CardContent sx={{ p: 2.1, "&:last-child": { pb: 2.1 } }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
            <Avatar variant="rounded" sx={{ width: 46, height: 46, bgcolor: visual.background, color: visual.color, borderRadius: 2.5 }}>
              <Icon />
            </Avatar>
            <Stack direction="row" spacing={0.2} alignItems="center">
              {entry.favorite && <FavoriteRounded sx={{ fontSize: 16, color: "#df7894" }} />}
              <Tooltip title="More options">
                <IconButton size="small" onClick={(event) => openMenu(event, entry)} aria-label={`Options for ${entry.name}`}>
                  <MoreHorizRounded fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          </Stack>
          <Box
            onClick={() => isFolder && openFolder(entry)}
            sx={{ mt: 2, minWidth: 0, cursor: isFolder ? "pointer" : "default" }}
          >
            <Typography fontWeight={680} noWrap title={entry.name}>{entry.name}</Typography>
            <Typography variant="caption" color="text.secondary">
              {isFolder ? "Folder" : formatBytes(entry.size)}
              {!isFolder && ` · ${formatDate(entry.modifiedAt)}`}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  };

  const renderListEntry = (entry) => {
    const visual = getFileVisual(entry);
    const Icon = visual.Icon;
    return (
      <Paper
        key={entry.id}
        variant="outlined"
        onDoubleClick={() => openEntry(entry)}
        sx={{
          px: 2,
          py: 1.25,
          borderColor: "#e9ecf4",
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          cursor: "default",
          "&:hover": { borderColor: "#cbd2f5", bgcolor: "#fcfcff" }
        }}
      >
        <Avatar variant="rounded" sx={{ width: 38, height: 38, bgcolor: visual.background, color: visual.color }}>
          <Icon fontSize="small" />
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography fontWeight={650} noWrap>{entry.name}</Typography>
          <Typography variant="caption" color="text.secondary">{entry.type === "folder" ? "Folder" : formatBytes(entry.size)}</Typography>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "none", sm: "block" }, minWidth: 115, textAlign: "right" }}>
          {formatDate(entry.modifiedAt)}
        </Typography>
        {entry.favorite && <FavoriteRounded sx={{ fontSize: 17, color: "#df7894" }} />}
        <IconButton size="small" onClick={(event) => openMenu(event, entry)} aria-label={`Options for ${entry.name}`}>
          <MoreHorizRounded fontSize="small" />
        </IconButton>
      </Paper>
    );
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="fixed" elevation={0} color="inherit" sx={{ bgcolor: "rgba(255,255,255,.94)", borderBottom: "1px solid #edf0f6", backdropFilter: "blur(14px)" }}>
        <Toolbar sx={{ minHeight: "72px !important", px: { xs: 2, md: 3 }, gap: 2 }}>
          <Stack direction="row" spacing={1.3} alignItems="center" sx={{ minWidth: { md: DRAWER_WIDTH - 24 } }}>
            <Avatar variant="rounded" sx={{ width: 38, height: 38, bgcolor: "primary.main", color: "#fff", borderRadius: 2.5 }}>
              <FolderOpenRounded />
            </Avatar>
            <Box>
              <Typography fontWeight={800} letterSpacing="-0.035em" lineHeight={1.1}>MUI File</Typography>
              <Typography variant="caption" color="text.secondary">Your local library</Typography>
            </Box>
          </Stack>
          <TextField
            size="small"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your files..."
            aria-label="Search files"
            sx={{ width: { xs: "100%", sm: 340, md: 420 }, ml: { md: 1 } }}
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment>,
              endAdornment: search ? <InputAdornment position="end"><IconButton size="small" onClick={() => setSearch("")}><CloseRounded fontSize="small" /></IconButton></InputAdornment> : null
            }}
          />
          <Box sx={{ flex: 1 }} />
          <Tooltip title="Stored in this browser on this device">
            <Chip icon={<ShieldOutlined sx={{ fontSize: "16px !important" }} />} label="Private storage" size="small" variant="outlined" sx={{ display: { xs: "none", sm: "flex" }, bgcolor: "#fff", borderColor: "#e8ebf3", color: "text.secondary", fontWeight: 600 }} />
          </Tooltip>
          <Avatar sx={{ width: 34, height: 34, bgcolor: "#e9edff", color: "primary.dark", fontSize: 13, fontWeight: 800 }}>ME</Avatar>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: "flex", pt: "72px", minHeight: "100vh" }}>
        <Box sx={{ display: { xs: "none", md: "block" }, width: DRAWER_WIDTH, flexShrink: 0 }}>
          <Drawer
            variant="permanent"
            sx={{
              width: DRAWER_WIDTH,
              "& .MuiDrawer-paper": {
                width: DRAWER_WIDTH,
                boxSizing: "border-box",
                top: 72,
                height: "calc(100% - 72px)",
                border: 0,
                borderRight: "1px solid #edf0f6",
                bgcolor: "#fff",
                px: 2,
                py: 2.5
              }
            }}
          >
            <Typography variant="overline" sx={{ color: "#a0a6b8", fontWeight: 750, letterSpacing: ".11em", px: 1.5, mb: 1 }}>LIBRARY</Typography>
            <List disablePadding sx={{ display: "grid", gap: 0.5 }}>
              {[
                { id: "all", label: "My files", Icon: FolderOpenRounded },
                { id: "recent", label: "Recent", Icon: AccessTimeRounded },
                { id: "starred", label: "Starred", Icon: FavoriteBorderRounded }
              ].map(({ id, label, Icon }) => (
                <ListItemButton
                  key={id}
                  selected={activeNav === id}
                  onClick={() => navigate(id)}
                  sx={{
                    borderRadius: 2.5,
                    py: 1.1,
                    color: activeNav === id ? "primary.dark" : "text.secondary",
                    "&.Mui-selected": { bgcolor: "#eef0ff", color: "primary.dark" },
                    "&.Mui-selected:hover": { bgcolor: "#e9ecff" }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 38, color: "inherit" }}><Icon fontSize="small" /></ListItemIcon>
                  <ListItemText primary={label} primaryTypographyProps={{ fontWeight: activeNav === id ? 700 : 550, fontSize: 14 }} />
                  {id === "starred" && entries.filter((entry) => entry.favorite).length > 0 && (
                    <Typography variant="caption" color="text.secondary">{entries.filter((entry) => entry.favorite).length}</Typography>
                  )}
                </ListItemButton>
              ))}
            </List>

            <Divider sx={{ my: 2.5 }} />
            <Typography variant="overline" sx={{ color: "#a0a6b8", fontWeight: 750, letterSpacing: ".11em", px: 1.5, mb: 1 }}>ON THIS DEVICE</Typography>
            <Paper variant="outlined" sx={{ p: 2, borderColor: "#edf0f6", bgcolor: "#fcfcff" }}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Avatar variant="rounded" sx={{ width: 34, height: 34, bgcolor: "#edf0ff", color: "primary.main" }}><StorageRounded fontSize="small" /></Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={700}>Browser storage</Typography>
                  <Typography variant="caption" color="text.secondary">{formatBytes(usedBytes)} used</Typography>
                </Box>
              </Stack>
              <LinearProgress variant="determinate" value={storagePercent} sx={{ mt: 2, height: 6, borderRadius: 10, bgcolor: "#e9ecf8", "& .MuiLinearProgress-bar": { borderRadius: 10 } }} />
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>Files stay in this browser profile.</Typography>
            </Paper>

            <Box sx={{ flex: 1 }} />
            <Paper sx={{ p: 2, bgcolor: "#f5f6ff", border: "1px solid #eceeff", boxShadow: "none" }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <CloudDoneRounded sx={{ color: "primary.main", fontSize: 20 }} />
                <Typography variant="body2" fontWeight={700}>Ready when you are</Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.7, lineHeight: 1.55 }}>
                Import files or a folder to build your private library.
              </Typography>
            </Paper>
            <Typography variant="caption" color="text.disabled" sx={{ px: 1.5, pt: 2 }}>MUI File · 1.0</Typography>
          </Drawer>
        </Box>

        <Box component="main" sx={{ flex: 1, minWidth: 0, maxWidth: 1600, mx: "auto", p: { xs: 2, sm: 3, lg: 4 } }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="space-between" alignItems={{ xs: "stretch", sm: "flex-start" }}>
            <Box>
              <Typography variant="h4" sx={{ fontSize: { xs: 28, md: 34 } }}>{pageTitle}</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.8 }}>{pageSubtitle}</Typography>
              {activeNav === "all" && (
                <Breadcrumbs sx={{ mt: 1.3, "& .MuiBreadcrumbs-separator": { color: "#aab0c0" } }}>
                  <Typography
                    onClick={() => setCurrentFolderId(null)}
                    variant="body2"
                    color={breadcrumbs.length ? "text.secondary" : "primary.main"}
                    fontWeight={breadcrumbs.length ? 500 : 700}
                    sx={{ cursor: "pointer" }}
                  >My files</Typography>
                  {breadcrumbs.map((folder, index) => (
                    <Typography
                      key={folder.id}
                      variant="body2"
                      onClick={() => setCurrentFolderId(folder.id)}
                      color={index === breadcrumbs.length - 1 ? "primary.main" : "text.secondary"}
                      fontWeight={index === breadcrumbs.length - 1 ? 700 : 500}
                      sx={{ cursor: "pointer" }}
                    >{folder.name}</Typography>
                  ))}
                </Breadcrumbs>
              )}
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Button variant="outlined" color="inherit" startIcon={<CreateNewFolderRounded />} onClick={() => { setNameDraft(""); setDialog({ type: "create", entry: null }); }} sx={{ borderColor: "#e2e6ef", bgcolor: "#fff", color: "text.primary" }}>
                New folder
              </Button>
              <Button variant="outlined" color="inherit" startIcon={<FolderOpenRounded />} onClick={importFolder} sx={{ borderColor: "#e2e6ef", bgcolor: "#fff", color: "text.primary" }}>
                Import folder
              </Button>
              <Button variant="contained" startIcon={<UploadFileRounded />} onClick={() => uploadInputRef.current?.click()}>
                Upload files
              </Button>
            </Stack>
          </Stack>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" }, gap: 1.5, mt: 3.5 }}>
            <Paper variant="outlined" sx={{ p: 2.2, borderColor: "#edf0f6", display: "flex", alignItems: "center", gap: 1.6 }}>
              <Avatar variant="rounded" sx={{ bgcolor: "#eef0ff", color: "primary.main", width: 42, height: 42 }}><InsertDriveFileRounded /></Avatar>
              <Box>
                <Typography variant="caption" color="text.secondary">Total files</Typography>
                <Typography variant="h5" lineHeight={1.2}>{fileEntries.length}</Typography>
              </Box>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2.2, borderColor: "#edf0f6", display: "flex", alignItems: "center", gap: 1.6 }}>
              <Avatar variant="rounded" sx={{ bgcolor: "#fff5e6", color: "#d49a37", width: 42, height: 42 }}><FolderRounded /></Avatar>
              <Box>
                <Typography variant="caption" color="text.secondary">Folders</Typography>
                <Typography variant="h5" lineHeight={1.2}>{entries.filter((entry) => entry.type === "folder").length}</Typography>
              </Box>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2.2, borderColor: "#edf0f6", display: "flex", alignItems: "center", gap: 1.6 }}>
              <Avatar variant="rounded" sx={{ bgcolor: "#eaf8f3", color: "#299b78", width: 42, height: 42 }}><StorageRounded /></Avatar>
              <Box>
                <Typography variant="caption" color="text.secondary">Space used by files</Typography>
                <Typography variant="h5" lineHeight={1.2}>{formatBytes(usedBytes)}</Typography>
              </Box>
            </Paper>
          </Box>

          <Paper
            variant="outlined"
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
            sx={{ mt: 3, p: { xs: 1.7, sm: 2.5 }, borderColor: "#edf0f6", minHeight: 420 }}
          >
            <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" spacing={1.5}>
              <Box>
                <Typography variant="h6">Files and folders</Typography>
                <Typography variant="caption" color="text.secondary">
                  {search ? `Search results for “${search}”` : activeNav === "all" ? `${visibleEntries.length} items in this location` : `${visibleEntries.length} items`}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <TextField
                  select
                  size="small"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  sx={{ minWidth: 150 }}
                  SelectProps={{ native: true }}
                  inputProps={{ "aria-label": "Sort files" }}
                >
                  <option value="name">Name</option>
                  <option value="modified">Last modified</option>
                  <option value="size">File size</option>
                </TextField>
                <Tooltip title="Grid view"><IconButton size="small" onClick={() => setLayout("grid")} color={layout === "grid" ? "primary" : "default"}><GridViewRounded /></IconButton></Tooltip>
                <Tooltip title="List view"><IconButton size="small" onClick={() => setLayout("list")} color={layout === "list" ? "primary" : "default"}><TableRowsRounded /></IconButton></Tooltip>
              </Stack>
            </Stack>

            <Divider sx={{ my: 2 }} />

            {!isReady ? (
              <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 300, gap: 2 }}>
                <LinearProgress sx={{ width: 180, borderRadius: 5 }} />
                <Typography color="text.secondary" variant="body2">Opening your local library…</Typography>
              </Stack>
            ) : visibleEntries.length === 0 ? (
              <Stack alignItems="center" justifyContent="center" textAlign="center" sx={{ minHeight: 330, px: 2 }}>
                <Avatar variant="rounded" sx={{ width: 68, height: 68, bgcolor: "#f0f2ff", color: "primary.main", mb: 2.2, borderRadius: 3 }}>
                  {search ? <SearchRounded sx={{ fontSize: 32 }} /> : activeNav === "starred" ? <FavoriteBorderRounded sx={{ fontSize: 32 }} /> : <FolderOpenRounded sx={{ fontSize: 32 }} />}
                </Avatar>
                <Typography variant="h6">{search ? "No matching files" : activeNav === "starred" ? "Nothing starred yet" : activeNav === "recent" ? "No recent files" : currentFolder ? "This folder is empty" : "Your library is ready"}</Typography>
                <Typography color="text.secondary" variant="body2" sx={{ maxWidth: 380, mt: 0.7 }}>
                  {search ? "Try another name or clear your search." : activeNav === "starred" ? "Use the item menu to add files and folders to your starred list." : activeNav === "recent" ? "Files you add will show up here for quick access." : "Upload a few files or import a folder from your computer to get started."}
                </Typography>
                {activeNav === "all" && !search && (
                  <Stack direction="row" spacing={1} sx={{ mt: 2.5 }}>
                    <Button variant="contained" startIcon={<UploadFileRounded />} onClick={() => uploadInputRef.current?.click()}>Upload files</Button>
                    <Button variant="outlined" startIcon={<FolderOpenRounded />} onClick={importFolder}>Import folder</Button>
                  </Stack>
                )}
              </Stack>
            ) : layout === "grid" ? (
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))", xl: "repeat(5, minmax(0, 1fr))" }, gap: 1.5 }}>
                {visibleEntries.map(renderEntry)}
              </Box>
            ) : (
              <Stack spacing={1}>{visibleEntries.map(renderListEntry)}</Stack>
            )}
          </Paper>

          <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }} justifyContent="space-between" sx={{ mt: 2.2, px: 0.5, gap: 1 }}>
            <Stack direction="row" alignItems="center" spacing={0.8}>
              <CheckCircleRounded sx={{ color: "#279b78", fontSize: 17 }} />
              <Typography variant="caption" color="text.secondary">Your files are stored locally in this browser.</Typography>
            </Stack>
            <Typography variant="caption" color="text.disabled">Double-click a folder to open it · Use the menu for more actions</Typography>
          </Stack>
        </Box>
      </Box>

      <input ref={uploadInputRef} hidden type="file" multiple onChange={(event) => onUploadChange(event, false)} />
      <input ref={folderInputRef} hidden type="file" multiple onChange={(event) => onUploadChange(event, true)} {...{ webkitdirectory: "", directory: "" }} />

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)} slotProps={{ paper: { sx: { minWidth: 190, borderRadius: 2.5, boxShadow: "0 12px 36px rgba(34,42,78,.14)" } } }}>
        {menuEntry?.type === "file" && <MenuItem onClick={() => { setPreviewEntry(menuEntry); setMenuAnchor(null); }}><ListItemIcon><InfoOutlined fontSize="small" /></ListItemIcon>Preview</MenuItem>}
        {menuEntry?.type === "file" && <MenuItem onClick={() => downloadEntry(menuEntry)}><ListItemIcon><DownloadRounded fontSize="small" /></ListItemIcon>Download</MenuItem>}
        <MenuItem onClick={() => toggleFavorite(menuEntry)}><ListItemIcon>{menuEntry?.favorite ? <FavoriteRounded fontSize="small" /> : <FavoriteBorderRounded fontSize="small" />}</ListItemIcon>{menuEntry?.favorite ? "Remove from starred" : "Add to starred"}</MenuItem>
        <MenuItem onClick={() => startRename(menuEntry)}><ListItemIcon><DriveFileRenameOutlineRounded fontSize="small" /></ListItemIcon>Rename</MenuItem>
        <Divider />
        <MenuItem onClick={() => { setDialog({ type: "delete", entry: menuEntry }); setMenuAnchor(null); }} sx={{ color: "error.main" }}><ListItemIcon sx={{ color: "error.main" }}><DeleteOutlineRounded fontSize="small" /></ListItemIcon>Delete</MenuItem>
      </Menu>

      <Dialog open={dialog.type === "create" || dialog.type === "rename"} onClose={() => setDialog({ type: "", entry: null })} fullWidth maxWidth="xs">
        <DialogTitle>{dialog.type === "create" ? "Create a folder" : "Rename item"}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label="Name"
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") dialog.type === "create" ? createFolder() : renameEntry();
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setDialog({ type: "", entry: null })}>Cancel</Button>
          <Button variant="contained" disabled={!nameDraft.trim()} onClick={dialog.type === "create" ? createFolder : renameEntry}>
            {dialog.type === "create" ? "Create folder" : "Save name"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={dialog.type === "delete"} onClose={() => setDialog({ type: "", entry: null })} fullWidth maxWidth="xs">
        <DialogTitle>Delete “{dialog.entry?.name}”?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {dialog.entry?.type === "folder" ? "This will permanently remove this folder and everything inside it from this browser's local library." : "This will permanently remove this file from this browser's local library."}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setDialog({ type: "", entry: null })}>Cancel</Button>
          <Button color="error" variant="contained" onClick={deleteEntry}>Delete</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(previewEntry)} onClose={() => setPreviewEntry(null)} fullWidth maxWidth="md">
        {previewEntry && (
          <>
            <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.2, pr: 1.5 }}>
              <Avatar variant="rounded" sx={{ width: 36, height: 36, bgcolor: getFileVisual(previewEntry).background, color: getFileVisual(previewEntry).color }}>
                {React.createElement(getFileVisual(previewEntry).Icon, { fontSize: "small" })}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={700} noWrap>{previewEntry.name}</Typography>
                <Typography variant="caption" color="text.secondary">{formatBytes(previewEntry.size)} · {formatDate(previewEntry.modifiedAt)}</Typography>
              </Box>
              <IconButton onClick={() => setPreviewEntry(null)}><CloseRounded /></IconButton>
            </DialogTitle>
            <DialogContent dividers sx={{ bgcolor: "#f7f8fc", minHeight: 260, p: { xs: 1, sm: 2 } }}>
              {previewEntry.mimeType?.startsWith("image/") && previewUrl ? (
                <Box component="img" src={previewUrl} alt={previewEntry.name} sx={{ display: "block", maxWidth: "100%", maxHeight: "68vh", objectFit: "contain", mx: "auto", borderRadius: 1 }} />
              ) : (previewEntry.mimeType === "application/pdf" || previewEntry.name.toLowerCase().endsWith(".pdf")) && previewUrl ? (
                <Box component="iframe" src={previewUrl} title={previewEntry.name} sx={{ width: "100%", height: "68vh", border: 0, bgcolor: "#fff", borderRadius: 1 }} />
              ) : previewText ? (
                <Box component="pre" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", bgcolor: "#fff", p: 2.5, borderRadius: 2, fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace", fontSize: 13, lineHeight: 1.65, m: 0, maxHeight: "68vh", overflow: "auto" }}>{previewText}</Box>
              ) : (
                <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 250, textAlign: "center", gap: 1 }}>
                  <Avatar variant="rounded" sx={{ width: 58, height: 58, bgcolor: "#eef0ff", color: "primary.main" }}>
                    {React.createElement(getFileVisual(previewEntry).Icon, { sx: { fontSize: 30 } })}
                  </Avatar>
                  <Typography fontWeight={700}>Preview isn't available for this file</Typography>
                  <Typography variant="body2" color="text.secondary">Download the file to open it with an app on your device.</Typography>
                </Stack>
              )}
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
              <Button onClick={() => setPreviewEntry(null)} color="inherit">Close</Button>
              <Button variant="contained" startIcon={<DownloadRounded />} onClick={() => downloadEntry(previewEntry)}>Download</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Snackbar open={notice.open} autoHideDuration={4000} onClose={() => setNotice((state) => ({ ...state, open: false }))} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
        <Alert onClose={() => setNotice((state) => ({ ...state, open: false }))} severity={notice.severity} variant="filled" sx={{ width: "100%" }}>{notice.message}</Alert>
      </Snackbar>
    </Box>
  );
}