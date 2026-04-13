import { useState, useEffect, useCallback } from "react";
import {
  Page,
  Modal,
  Card,
  FormLayout,
  TextField,
  Select,
  Button,
  Banner,
  Text,
  Stack,
  Spinner,
  ResourceList,
  ResourceItem,
  Popover,
  ActionList,
  Icon,
  Badge,
} from "@shopify/polaris";
import { SearchMinor } from "@shopify/polaris-icons";
import { TitleBar } from "@shopify/app-bridge-react";
import { useAppBridge } from "@shopify/app-bridge-react";
import { useTranslation } from "react-i18next";

const modernStyles = `
  .cdt-app .Polaris-Card { border-radius: 16px; box-shadow: 0 1px 2px rgba(0,0,0,0.07), 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e3e5e7; }
  .cdt-app .Polaris-Modal-Dialog__Modal { border-radius: 20px; overflow: hidden; }
  .cdt-app .Polaris-TextField__Input { border-radius: 12px; padding: 12px 16px; }
  .cdt-app .Polaris-TextField { border-radius: 12px; }
  .cdt-app .Polaris-TextField .Polaris-TextField__Backdrop { border-radius: 12px; }
  .cdt-app .Polaris-Select .Polaris-Select__Content { border-radius: 12px; padding: 12px 16px; }
  .cdt-app .Polaris-Select .Polaris-Select__Backdrop { border-radius: 12px; }
  .cdt-app .Polaris-Button { border-radius: 12px; font-weight: 600; padding: 8px 16px; }
  .cdt-app .Polaris-Button--primary { background: #1a1a1a; border-color: #1a1a1a; box-shadow: 0 1px 3px rgba(0,0,0,0.15); }
  .cdt-app .Polaris-Button--primary:hover { background: #333; }
  .cdt-app .Polaris-Banner { border-radius: 14px; }
  .cdt-app .Polaris-ResourceItem { border-radius: 14px; transition: box-shadow 0.15s; }
  .cdt-app .Polaris-ResourceItem:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
  .cdt-app .Polaris-Badge { border-radius: 10px; font-weight: 600; }
  .cdt-app .Polaris-Popover__Content { border-radius: 14px; }
  .cdt-app .Polaris-ActionList { border-radius: 14px; }
  .cdt-app .cdt-stat { display: inline-flex; align-items: center; gap: 4px; padding: 4px 12px; background: #f6f6f7; border-radius: 10px; font-size: 12px; color: #6d7175; margin-right: 8px; }
  .cdt-app .cdt-stat strong { color: #202223; font-weight: 600; }
`;

export default function HomePage() {
  const { t } = useTranslation();
  const shopify = useAppBridge();

  const [timers, setTimers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form
  const [title, setTitle] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");
  const [description, setDescription] = useState("");
  const [targetingType, setTargetingType] = useState("all");
  const [targetingIds, setTargetingIds] = useState([]);

  // Search & sort
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  // Popover per-row
  const [activePopoverId, setActivePopoverId] = useState(null);

  const fetchTimers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/timers", {
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load timers");
      const data = await res.json();
      setTimers(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTimers();
  }, [fetchTimers]);

  const filteredTimers = timers
    .filter((t) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const da = new Date(a.createdAt);
      const db = new Date(b.createdAt);
      return sortOrder === "oldest" ? da - db : db - da;
    });

  const handleSave = async () => {
    setError("");
    setSuccess("");
    if (!title.trim()) {
      setError("Timer name is required.");
      return;
    }
    if (!endDate) {
      setError("End date is required.");
      return;
    }

    setSaving(true);
    try {
      const endISO =
        endDate && endTime
          ? new Date(`${endDate}T${endTime}`).toISOString()
          : new Date(`${endDate}T23:59:59`).toISOString();

      const body = {
        title,
        type: "fixed",
        endDate: endISO,
        description,
        targeting: { type: targetingType, ids: targetingIds },
      };

      const url = editingId ? `/api/timers/${editingId}` : "/api/timers";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to save timer");
      }

      setSuccess(editingId ? "Timer updated!" : "Timer created!");
      closeModal();
      fetchTimers();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (timer) => {
    setEditingId(timer._id);
    setTitle(timer.title);
    setDescription(timer.description || "");
    if (timer.endDate) {
      const ed = new Date(timer.endDate);
      setEndDate(ed.toISOString().slice(0, 10));
      setEndTime(ed.toISOString().slice(11, 16));
    } else {
      setEndDate("");
      setEndTime("");
    }
    setTargetingType(timer.targeting?.type || "all");
    setTargetingIds(timer.targeting?.ids || []);
    setActivePopoverId(null);
    setModalOpen(true);
  };

  const handleToggle = async (id) => {
    setActivePopoverId(null);
    try {
      const res = await fetch(`/api/timers/${id}/toggle`, { method: "PATCH" });
      if (!res.ok) throw new Error("Failed to toggle timer");
      fetchTimers();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDelete = async (id) => {
    setActivePopoverId(null);
    try {
      const res = await fetch(`/api/timers/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete timer");
      fetchTimers();
    } catch (e) {
      setError(e.message);
    }
  };

  const openResourcePicker = async () => {
    try {
      const resourceType =
        targetingType === "collections" ? "collection" : "product";
      const selected = await shopify.resourcePicker({
        type: resourceType,
        multiple: true,
      });
      if (selected && selected.length > 0) {
        setTargetingIds(selected.map((item) => item.id));
      }
    } catch (e) {
      // User cancelled
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setEndDate("");
    setEndTime("");
    setDescription("");
    setTargetingType("all");
    setTargetingIds([]);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="cdt-app">
      <style>{modernStyles}</style>
      <Page
        title="Countdown Timer Manager"
        subtitle="Create and manage countdown timers for your promotions"
        primaryAction={{
          content: "+ Create timer",
          onAction: () => setModalOpen(true),
        }}
      >
        <TitleBar title="Countdown Timer Manager" />

        {error && (
          <div style={{ marginBottom: "16px" }}>
            <Banner status="critical" onDismiss={() => setError("")}>
              <p>{error}</p>
            </Banner>
          </div>
        )}
        {success && (
          <div style={{ marginBottom: "16px" }}>
            <Banner status="success" onDismiss={() => setSuccess("")}>
              <p>{success}</p>
            </Banner>
          </div>
        )}

        <Card>
          <div style={{ padding: "16px" }}>
            <div
              style={{
                display: "flex",
                gap: "12px",
                marginBottom: "16px",
                alignItems: "center",
              }}
            >
              <div style={{ flex: 1 }}>
                <TextField
                  placeholder="Search timers"
                  value={searchQuery}
                  onChange={setSearchQuery}
                  autoComplete="off"
                  prefix={<Icon source={SearchMinor} />}
                  label="Search timers"
                  labelHidden
                />
              </div>
              <div style={{ minWidth: "200px" }}>
                <Select
                  label="Sort"
                  labelHidden
                  options={[
                    { label: "date (newest first)", value: "newest" },
                    { label: "date (oldest first)", value: "oldest" },
                  ]}
                  value={sortOrder}
                  onChange={setSortOrder}
                />
              </div>
            </div>

            {loading ? (
              <div style={{ textAlign: "center", padding: "40px 0" }}>
                <Spinner size="large" />
              </div>
            ) : filteredTimers.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "48px 20px",
                  color: "#6d7175",
                }}
              >
                <Text variant="bodyMd" as="p" color="subdued">
                  No timers yet. Click &quot;+ Create timer&quot; to get
                  started.
                </Text>
              </div>
            ) : (
              <ResourceList
                resourceName={{ singular: "timer", plural: "timers" }}
                items={filteredTimers}
                renderItem={(timer) => {
                  const popoverActive = activePopoverId === timer._id;
                  const activator = (
                    <Button
                      plain
                      onClick={() =>
                        setActivePopoverId(
                          popoverActive ? null : timer._id
                        )
                      }
                      accessibilityLabel="Actions"
                    >
                      <span
                        style={{
                          fontSize: "20px",
                          lineHeight: 1,
                          color: "#8c9196",
                        }}
                      >
                        &#x2026;
                      </span>
                    </Button>
                  );

                  return (
                    <ResourceItem
                      id={timer._id}
                      accessibilityLabel={timer.title}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              marginBottom: "4px",
                            }}
                          >
                            <Text
                              variant="bodyMd"
                              fontWeight="bold"
                              as="span"
                            >
                              {timer.title}
                            </Text>
                            {timer.active ? (
                              <Badge status="success" size="small">
                                Active
                              </Badge>
                            ) : (
                              <Badge size="small">Inactive</Badge>
                            )}
                          </div>
                          {timer.description && (
                            <div style={{ marginBottom: "4px" }}>
                              <Text
                                variant="bodySm"
                                color="subdued"
                                as="span"
                              >
                                {timer.description}
                              </Text>
                            </div>
                          )}
                          <div style={{ marginBottom: "6px" }}>
                            <Text
                              variant="bodySm"
                              color="subdued"
                              as="span"
                            >
                              Ends: {formatDate(timer.endDate)}
                            </Text>
                          </div>
                          <div>
                            <span className="cdt-stat">
                              Impressions:{" "}
                              <strong>{timer.impressions || 0}</strong>
                            </span>
                            <span className="cdt-stat">
                              Add to Carts:{" "}
                              <strong>
                                {timer.addToCartClicks || 0}
                              </strong>
                            </span>
                          </div>
                        </div>
                        <Popover
                          active={popoverActive}
                          activator={activator}
                          onClose={() => setActivePopoverId(null)}
                          preferredAlignment="right"
                        >
                          <ActionList
                            items={[
                              {
                                content: "Edit",
                                onAction: () => handleEdit(timer),
                              },
                              {
                                content: timer.active
                                  ? "Deactivate"
                                  : "Activate",
                                onAction: () =>
                                  handleToggle(timer._id),
                              },
                              {
                                content: "Delete",
                                destructive: true,
                                onAction: () =>
                                  handleDelete(timer._id),
                              },
                            ]}
                          />
                        </Popover>
                      </div>
                    </ResourceItem>
                  );
                }}
              />
            )}
          </div>
        </Card>

        <Modal
          open={modalOpen}
          onClose={closeModal}
          title={editingId ? "Edit Timer" : "Create New Timer"}
          primaryAction={{
            content: editingId ? "Update timer" : "Create timer",
            onAction: handleSave,
            loading: saving,
          }}
          secondaryActions={[{ content: "Cancel", onAction: closeModal }]}
        >
          <Modal.Section>
            <FormLayout>
              <TextField
                label="Timer name"
                requiredIndicator
                value={title}
                onChange={setTitle}
                maxLength={120}
                autoComplete="off"
                placeholder="Enter timer name"
              />

              <FormLayout.Group>
                <TextField
                  label="End date"
                  type="date"
                  value={endDate}
                  onChange={setEndDate}
                  autoComplete="off"
                />
                <TextField
                  label="End time"
                  type="time"
                  value={endTime}
                  onChange={setEndTime}
                  autoComplete="off"
                />
              </FormLayout.Group>

              <TextField
                label="Promotion description"
                value={description}
                onChange={setDescription}
                multiline={4}
                autoComplete="off"
                placeholder="Enter promotion details"
              />

              <Select
                label="Show timer on"
                options={[
                  { label: "All products", value: "all" },
                  { label: "Specific products", value: "products" },
                  { label: "Specific collections", value: "collections" },
                ]}
                value={targetingType}
                onChange={(val) => {
                  setTargetingType(val);
                  setTargetingIds([]);
                }}
              />

              {targetingType !== "all" && (
                <Stack vertical spacing="tight">
                  <Button onClick={openResourcePicker}>
                    Select{" "}
                    {targetingType === "products"
                      ? "Products"
                      : "Collections"}
                  </Button>
                  {targetingIds.length > 0 && (
                    <Text variant="bodySm" color="subdued" as="p">
                      {targetingIds.length} item(s) selected
                    </Text>
                  )}
                </Stack>
              )}
            </FormLayout>
          </Modal.Section>
        </Modal>
      </Page>
    </div>
  );
}
