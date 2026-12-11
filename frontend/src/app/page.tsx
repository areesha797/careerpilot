"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AnalyticsCharts from "@/components/AnalyticsCharts";
import KeywordExtractor from "@/components/KeywordExtractor";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Snackbar,
  TextField,
  Typography,
} from "@mui/material";
import {
  AddRounded,
  DeleteOutlineRounded,
  AppsRounded,
  AssessmentRounded,
  AutoAwesomeRounded,
  BookmarkBorderRounded,
  CalendarMonthRounded,
  ChevronRightRounded,
  DashboardRounded,
  FilterListRounded,
  LogoutRounded,
  NotificationsNoneRounded,
  SearchRounded,
  SettingsOutlined,
  WorkOutlineRounded,
} from "@mui/icons-material";

import { ApiRequestError, apiRequest } from "@/lib/api";
import type {
  ApplicationStatus,
  CreateJobApplication,
  JobApplication,
} from "@/lib/types";
import ApplicationFormDialog from "@/components/ApplicationFormDialog";
import ApplicationDetailsDialog from "@/components/ApplicationDetailsDialog";
import DeleteConfirmationDialog from "@/components/DeleteConfirmationDialog";

const navigation = [
  { label: "Dashboard", icon: DashboardRounded },
  { label: "My Applications", icon: WorkOutlineRounded },
  { label: "Saved Jobs", icon: BookmarkBorderRounded },
  { label: "Skill Insights", icon: AssessmentRounded },
];

const statusStyles: Record<
  ApplicationStatus,
  { label: string; color: string; background: string }
> = {
  wishlist: {
    label: "Wishlist",
    color: "#c7b8fa",
    background: "rgba(164, 139, 245, 0.12)",
  },
  applied: {
    label: "Applied",
    color: "#9fc2ff",
    background: "rgba(89, 145, 255, 0.13)",
  },
  assessment: {
    label: "Assessment",
    color: "#e9c18a",
    background: "rgba(230, 170, 83, 0.13)",
  },
  interview: {
    label: "Interview",
    color: "#7ee2ba",
    background: "rgba(53, 191, 139, 0.12)",
  },
  offer: {
    label: "Offer",
    color: "#7ee2ba",
    background: "rgba(53, 191, 139, 0.18)",
  },
  rejected: {
    label: "Rejected",
    color: "#f49b9b",
    background: "rgba(244, 100, 100, 0.12)",
  },
};

const companyColors = ["#b8c7ff", "#b5ead7", "#f4d3a1", "#e8c7fa", "#f2b9c8"];

function formatDate(dateString: string | null) {
  if (!dateString) return "Not specified";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function Home() {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<{
    username: string;
  } | null>(null);

  const [authLoading, setAuthLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [statusFilter, setStatusFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] =
    useState<JobApplication | null>(null);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [applicationToView, setApplicationToView] =
    useState<JobApplication | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [applicationToDelete, setApplicationToDelete] =
    useState<JobApplication | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [successOpen, setSuccessOpen] = useState(false);

  const loadApplications = useCallback(async () => {
    try {
      const data = await apiRequest<JobApplication[]>("/api/applications/");

      setApplications(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load applications.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function checkAuthentication() {
      try {
        const user = await apiRequest<{ username: string }>("/api/auth/me/");

        if (cancelled) return;

        setCurrentUser(user);

        const data = await apiRequest<JobApplication[]>("/api/applications/");

        if (cancelled) return;

        setApplications(data);
        setError(null);
      } catch (err) {
        if (cancelled) return;

        if (
          err instanceof ApiRequestError &&
          (err.status === 401 || err.status === 403)
        ) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof Error ? err.message : "Could not load dashboard.",
        );
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
          setLoading(false);
        }
      }
    }

    checkAuthentication();

    return () => {
      cancelled = true;
    };
  }, [router]);
  async function handleLogout() {
    try {
      await apiRequest("/api/auth/logout/", {
        method: "POST",
      });

      router.replace("/login");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not log out. Please try again.",
      );
    }
  }
  async function handleSaveApplication(data: CreateJobApplication) {
    if (selectedApplication) {
      await apiRequest<JobApplication>(
        `/api/applications/${selectedApplication.id}/`,
        {
          method: "PATCH",
          body: JSON.stringify(data),
        },
      );
    } else {
      await apiRequest<JobApplication>("/api/applications/", {
        method: "POST",
        body: JSON.stringify(data),
      });
    }

    setSuccessMessage(
      selectedApplication
        ? "Application updated successfully!"
        : "Application added successfully!",
    );
    setSuccessOpen(true);
    setLoading(true);
    await loadApplications();
  }

  function handleOpenCreate() {
    setSelectedApplication(null);
    setFormOpen(true);
  }

  function handleOpenEdit(application: JobApplication) {
    setSelectedApplication(application);
    setFormOpen(true);
  }

  function handleCloseForm() {
    setFormOpen(false);
    setSelectedApplication(null);
  }

  function handleOpenDetails(application: JobApplication) {
    setApplicationToView(application);
    setDetailsOpen(true);
  }

  function handleCloseDetails() {
    setDetailsOpen(false);
    setApplicationToView(null);
  }

  function handleEditFromDetails(application: JobApplication) {
    handleCloseDetails();
    handleOpenEdit(application);
  }

  function handleDeleteFromDetails(application: JobApplication) {
    handleCloseDetails();
    handleOpenDelete(application);
  }

  function handleOpenDelete(application: JobApplication) {
    setApplicationToDelete(application);
    setDeleteError(null);
    setDeleteDialogOpen(true);
  }

  function handleCloseDelete() {
    if (deleting) return;

    setDeleteDialogOpen(false);
    setApplicationToDelete(null);
    setDeleteError(null);
  }

  async function handleConfirmDelete() {
    if (!applicationToDelete) return;

    setDeleting(true);
    setDeleteError(null);

    try {
      await apiRequest<void>(`/api/applications/${applicationToDelete.id}/`, {
        method: "DELETE",
      });

      setSuccessMessage("Application deleted successfully!");
      setSuccessOpen(true);

      setDeleteDialogOpen(false);
      setApplicationToDelete(null);
      setLoading(true);
      await loadApplications();
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : "Could not delete the application.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const availableLocations = useMemo(() => {
    return Array.from(
      new Set(
        applications
          .map((application) => application.location.trim())
          .filter(Boolean),
      ),
    ).sort((a, b) => a.localeCompare(b));
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const filtered = applications.filter((application) => {
      const matchesSearch = [
        application.company_name,
        application.job_title,
        application.location,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesStatus =
        statusFilter === "All" || application.status === statusFilter;

      const matchesLocation =
        locationFilter === "All" || application.location === locationFilter;

      return matchesSearch && matchesStatus && matchesLocation;
    });

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return (
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );

        case "company":
          return a.company_name.localeCompare(b.company_name);

        case "job_title":
          return a.job_title.localeCompare(b.job_title);

        case "newest":
        default:
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
      }
    });
  }, [applications, search, statusFilter, locationFilter, sortBy]);

  const statistics = [
    {
      label: "Total applications",
      value: applications.length,
      note: "Across all statuses",
      icon: <WorkOutlineRounded />,
      accent: "blue",
    },
    {
      label: "Interviews",
      value: applications.filter((app) => app.status === "interview").length,
      note: "Interview opportunities",
      icon: <CalendarMonthRounded />,
      accent: "green",
    },
    {
      label: "Assessments",
      value: applications.filter((app) => app.status === "assessment").length,
      note: "Pending or completed",
      icon: <AssessmentRounded />,
      accent: "amber",
    },
    {
      label: "Offers received",
      value: applications.filter((app) => app.status === "offer").length,
      note: "Offers tracked",
      icon: <AutoAwesomeRounded />,
      accent: "purple",
    },
  ];
  if (authLoading || !currentUser) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0b1020",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }
  return (
    <Box className="dashboard-shell">
      <Box component="aside" className="sidebar">
        <Box className="brand">
          <Box className="brand-mark">
            <AutoAwesomeRounded />
          </Box>
          <Typography className="brand-name">
            Career<span>Pilot</span>
          </Typography>
        </Box>

        <Typography className="nav-caption">WORKSPACE</Typography>

        <Stack spacing={0.6}>
          {navigation.map(({ label, icon: Icon }) => (
            <Button
              key={label}
              className={`nav-item ${
                activeNav === label ? "nav-item-active" : ""
              }`}
              onClick={() => setActiveNav(label)}
              startIcon={<Icon />}
              fullWidth
            >
              {label}
              {label === "My Applications" && (
                <span className="nav-count">{applications.length}</span>
              )}
            </Button>
          ))}
        </Stack>

        <Divider className="sidebar-divider" />

        <Typography className="nav-caption">TOOLS</Typography>

        <Button
          className={`nav-item ${
            activeNav === "Calendar" ? "nav-item-active" : ""
          }`}
          startIcon={<CalendarMonthRounded />}
          onClick={() => setActiveNav("Calendar")}
          fullWidth
        >
          Application Calendar
        </Button>

        <Button
          className={`nav-item ${
            activeNav === "Insights" ? "nav-item-active" : ""
          }`}
          startIcon={<AppsRounded />}
          onClick={() => setActiveNav("Insights")}
          fullWidth
        >
          Insights
        </Button>

        <Box className="sidebar-bottom">
          <Box className="upgrade-card">
            <Box className="upgrade-icon">
              <AutoAwesomeRounded />
            </Box>
            <Typography className="upgrade-title">
              Your next opportunity starts here.
            </Typography>
            <Typography className="upgrade-description">
              Track applications and discover your next skill to improve.
            </Typography>
          </Box>

          <Button
            className="nav-item settings-item"
            startIcon={<SettingsOutlined />}
            onClick={() => setActiveNav("Settings")}
            fullWidth
          >
            Settings
          </Button>

          <Box className="profile">
            <Box className="avatar">
              {currentUser.username.slice(0, 2).toUpperCase()}
            </Box>

            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography className="profile-name">
                {currentUser.username}
              </Typography>

              <Typography className="profile-caption">Job seeker</Typography>
            </Box>

            <IconButton
              onClick={handleLogout}
              aria-label="Logout"
              title="Logout"
              sx={{ color: "#94a3bd" }}
            >
              <LogoutRounded />
            </IconButton>
          </Box>
        </Box>
      </Box>

      <Box component="main" className="main-content">
        <Box className="topbar">
          <Box>
            <Typography className="breadcrumb">
              Workspace <ChevronRightRounded /> {activeNav}
            </Typography>
          </Box>

          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
            <TextField
              size="small"
              placeholder="Search anything..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="top-search"
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRounded />
                    </InputAdornment>
                  ),
                },
              }}
            />

            <IconButton
              className="notification-button"
              aria-label="Notifications"
            >
              <NotificationsNoneRounded />
              <span className="notification-dot" />
            </IconButton>
          </Stack>
        </Box>

        <Box className="page-content">
          {activeNav === "Skill Insights" ? (
            <KeywordExtractor />
          ) : (
            <>
              <Box className="welcome-row">
                <Box>
                  <Typography className="eyebrow">
                    YOUR CAREER, IN FOCUS
                  </Typography>
                  <Typography component="h1" className="page-title">
                    Good things take <span>progress.</span>
                  </Typography>
                  <Typography className="page-subtitle">
                    One organized step closer to your next opportunity.
                  </Typography>
                </Box>

                <Button
                  variant="contained"
                  startIcon={<AddRounded />}
                  className="primary-button"
                  onClick={handleOpenCreate}
                >
                  Add application
                </Button>
              </Box>

              {error && (
                <Box className="demo-notice" role="alert">
                  <Typography>{error}</Typography>
                  <Button
                    onClick={() => {
                      setLoading(true);
                      void loadApplications();
                    }}
                  >
                    Retry
                  </Button>
                </Box>
              )}

              {deleteError && (
                <Box className="demo-notice" role="alert">
                  <Typography>{deleteError}</Typography>
                  <Button onClick={() => setDeleteError(null)}>Dismiss</Button>
                </Box>
              )}

              <Box className="stats-grid">
                {statistics.map((stat) => (
                  <StatCard
                    key={stat.label}
                    label={stat.label}
                    value={loading ? "—" : String(stat.value)}
                    note={loading ? "Loading..." : stat.note}
                    icon={stat.icon}
                    accent={stat.accent}
                  />
                ))}
              </Box>

              <AnalyticsCharts applications={applications} loading={loading} />

              <Paper elevation={0} className="applications-panel">
                <Box className="panel-header">
                  <Box>
                    <Typography component="h2" className="section-title">
                      Recent applications
                    </Typography>
                    <Typography className="section-subtitle">
                      Keep track of the opportunities on your radar.
                    </Typography>
                  </Box>

                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1.5}
                    sx={{ width: { xs: "100%", sm: "auto" } }}
                  >
                    <TextField
                      select
                      size="small"
                      label="Status"
                      value={statusFilter}
                      onChange={(event) => setStatusFilter(event.target.value)}
                      sx={{ minWidth: 145 }}
                    >
                      <MenuItem value="All">All statuses</MenuItem>
                      <MenuItem value="wishlist">Wishlist</MenuItem>
                      <MenuItem value="applied">Applied</MenuItem>
                      <MenuItem value="assessment">Assessment</MenuItem>
                      <MenuItem value="interview">Interview</MenuItem>
                      <MenuItem value="offer">Offer</MenuItem>
                      <MenuItem value="rejected">Rejected</MenuItem>
                    </TextField>

                    <TextField
                      select
                      size="small"
                      label="Location"
                      value={locationFilter}
                      onChange={(event) =>
                        setLocationFilter(event.target.value)
                      }
                      sx={{ minWidth: 145 }}
                    >
                      <MenuItem value="All">All locations</MenuItem>
                      {availableLocations.map((location) => (
                        <MenuItem key={location} value={location}>
                          {location}
                        </MenuItem>
                      ))}
                    </TextField>

                    <TextField
                      select
                      size="small"
                      label="Sort by"
                      value={sortBy}
                      onChange={(event) => setSortBy(event.target.value)}
                      sx={{ minWidth: 145 }}
                    >
                      <MenuItem value="newest">Newest first</MenuItem>
                      <MenuItem value="oldest">Oldest first</MenuItem>
                      <MenuItem value="company">Company name</MenuItem>
                      <MenuItem value="job_title">Job title</MenuItem>
                    </TextField>
                  </Stack>
                </Box>

                <Box className="table-scroll">
                  <Box className="application-table">
                    <Box className="table-row table-heading">
                      <Typography>COMPANY / ROLE</Typography>
                      <Typography>STATUS</Typography>
                      <Typography>DATE ADDED</Typography>
                      <Box />
                    </Box>

                    {loading && (
                      <Box className="empty-state">
                        <CircularProgress size={26} />
                        <Typography sx={{ mt: 1 }}>
                          Loading your applications...
                        </Typography>
                      </Box>
                    )}

                    {!loading &&
                      !error &&
                      filteredApplications.map((application, index) => {
                        const status = statusStyles[application.status];
                        const initials = application.company_name
                          .split(" ")
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((word) => word[0].toUpperCase())
                          .join("");

                        return (
                          <Box className="table-row" key={application.id}>
                            <Box
                              className="company-cell"
                              onClick={() => handleOpenDetails(application)}
                              sx={{ cursor: "pointer" }}
                            >
                              <Box
                                className="company-logo"
                                sx={{
                                  backgroundColor:
                                    companyColors[index % companyColors.length],
                                }}
                              >
                                {initials}
                              </Box>
                              <Box>
                                <Typography className="company-name">
                                  {application.company_name}
                                </Typography>
                                <Typography className="company-role">
                                  {application.job_title}
                                  {application.location
                                    ? ` · ${application.location}`
                                    : ""}
                                </Typography>
                              </Box>
                            </Box>

                            <Box>
                              <Chip
                                size="small"
                                label={status.label}
                                className="status-chip"
                                sx={{
                                  color: status.color,
                                  backgroundColor: status.background,
                                }}
                              />
                            </Box>

                            <Typography className="date-cell">
                              {formatDate(
                                application.applied_date ||
                                  application.created_at,
                              )}
                            </Typography>

                            <Stack direction="row" spacing={0.5}>
                              <IconButton
                                className="row-action"
                                aria-label={`Edit ${application.company_name}`}
                                onClick={() => handleOpenEdit(application)}
                              >
                                <ChevronRightRounded />
                              </IconButton>

                              <IconButton
                                color="error"
                                aria-label={`Delete ${application.company_name}`}
                                onClick={() => handleOpenDelete(application)}
                              >
                                <DeleteOutlineRounded />
                              </IconButton>
                            </Stack>
                          </Box>
                        );
                      })}

                    {!loading &&
                      !error &&
                      filteredApplications.length === 0 && (
                        <Box className="empty-state">
                          {applications.length === 0
                            ? "No applications yet. Add your first application to get started."
                            : "No applications match your search or filter."}
                        </Box>
                      )}
                  </Box>
                </Box>

                <Box className="panel-footer">
                  <Typography>
                    {loading
                      ? "Loading applications..."
                      : `Showing ${filteredApplications.length} of ${applications.length} applications`}
                  </Typography>

                  <Button
                    className="view-all-button"
                    endIcon={<ChevronRightRounded />}
                    onClick={() => setActiveNav("My Applications")}
                  >
                    View applications
                  </Button>
                </Box>
              </Paper>

              <Box className="bottom-grid">
                <Paper elevation={0} className="insight-card">
                  <Box className="insight-icon">
                    <AutoAwesomeRounded />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography className="insight-title">
                      Your next step, made clearer
                    </Typography>
                    <Typography className="insight-description">
                      CareerPilot will help you compare job requirements with
                      your skills and identify areas to work on.
                    </Typography>
                  </Box>
                  <ChevronRightRounded className="insight-arrow" />
                </Paper>

                <Paper elevation={0} className="goal-card">
                  <Typography className="goal-label">
                    A LITTLE PROGRESS ADDS UP
                  </Typography>
                  <Typography className="goal-title">
                    Keep showing up.
                  </Typography>
                  <Typography className="goal-description">
                    Every application is a step toward the right opportunity.
                  </Typography>
                </Paper>
              </Box>

              <Typography className="page-footer">
                CareerPilot · Built to make your job search more intentional.
              </Typography>
            </>
          )}
        </Box>
      </Box>

      <ApplicationDetailsDialog
        open={detailsOpen}
        application={applicationToView}
        onClose={handleCloseDetails}
        onEdit={handleEditFromDetails}
        onDelete={handleDeleteFromDetails}
      />

      {formOpen && (
        <ApplicationFormDialog
          key={selectedApplication?.id ?? "new"}
          open={formOpen}
          application={selectedApplication}
          onClose={handleCloseForm}
          onSubmit={handleSaveApplication}
        />
      )}

      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        applicationName={applicationToDelete?.company_name ?? ""}
        deleting={deleting}
        onClose={handleCloseDelete}
        onConfirm={handleConfirmDelete}
      />
      <Snackbar
        open={successOpen}
        autoHideDuration={4000}
        onClose={(_, reason) => {
          if (reason === "clickaway") return;
          setSuccessOpen(false);
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSuccessOpen(false)}
          severity="success"
          variant="filled"
          sx={{ width: "100%" }}
        >
          {successMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
}

function StatCard({
  label,
  value,
  note,
  icon,
  accent,
}: {
  label: string;
  value: string;
  note: string;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <Paper elevation={0} className="stat-card">
      <Box className="stat-top">
        <Typography className="stat-label">{label}</Typography>
        <Box className={`stat-icon stat-icon-${accent}`}>{icon}</Box>
      </Box>
      <Typography className="stat-value">{value}</Typography>
      <Typography className="stat-note">{note}</Typography>
    </Paper>
  );
}
