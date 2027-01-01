import {
  ActionIcon,
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  IconArchive,
  IconArrowLeft,
  IconGauge,
  IconPencil,
  IconTrash,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useIsMobile } from "../lib/breakpoints";
import { AdjustRemainModal } from "../components/AdjustRemainModal";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyStateCard } from "../components/EmptyStateCard";
import { CopyableMono } from "../components/CopyableMono";
import { SpoolIllustration } from "../components/SpoolIllustration";
import { formatAmsLocation } from "../components/formatAmsLocation";
import { useMatchStatus } from "../components/matchStatus";
import { PageShell } from "../components/PageShell";
import { ReportUnknownFilamentAlert } from "../components/ReportUnknownFilamentAlert";
import { spoolFillColor } from "../components/spoolFillColor";
import { spoolLabels } from "../components/spoolLabel";
import {
  useArchiveSpool,
  useRemoveSpool,
  useSpoolHistory,
  useSpoolLocation,
  useSpoolMap,
  useSpoolReportsRemain,
  useSpools,
} from "../hooks";
import { SpoolUsageHistory } from "../components/SpoolUsageHistory";
import type { Spool } from "../api";

export default function SpoolDetailPage() {
  const { tagId } = useParams<{ tagId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const matchStatus = useMatchStatus();
  const isMobile = useIsMobile();

  // Same query as `useSpoolMap`, taken raw so a pending or failed load is
  // told apart from "no such spool" instead of all three rendering a spinner.
  const {
    isPending: spoolsPending,
    isError: spoolsFailed,
    error: spoolsError,
  } = useSpools();
  const spoolMap = useSpoolMap();
  const spool: Spool | undefined = tagId ? spoolMap.get(tagId) : undefined;
  const location = useSpoolLocation(tagId ?? "");
  const amsManagesRemain = useSpoolReportsRemain(tagId ?? "");

  const archiveSpool = useArchiveSpool();
  const removeSpool = useRemoveSpool();

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const historyQuery = useSpoolHistory(tagId);

  if (!tagId) {
    return null;
  }

  if (!spool) {
    return (
      <PageShell>
        <Stack gap="lg">
          <BackLink />
          {spoolsFailed ? (
            <Alert color="red" title={t("spools.failed_to_load")}>
              {spoolsError instanceof Error
                ? spoolsError.message
                : String(spoolsError)}
            </Alert>
          ) : spoolsPending ? (
            <Loader />
          ) : (
            <EmptyStateCard description={t("spool_detail.not_found")} />
          )}
        </Stack>
      </PageShell>
    );
  }

  const status = matchStatus[spool.match_type];
  const totalWeight =
    spool.weight != null && Number.isFinite(spool.weight) && spool.weight > 0
      ? spool.weight
      : null;

  const swatches =
    spool.color_hexes && spool.color_hexes.length > 0
      ? spool.color_hexes
      : spool.color_hex
        ? [spool.color_hex]
        : [];
  const heroHex = swatches[0] ?? null;

  const labels = spoolLabels(spool);

  return (
    <PageShell>
      <Stack gap="lg">
        <Group justify="space-between" gap="md" wrap="nowrap">
          <BackLink />
          <Tooltip
            label={t("spools.adjust_remain_disabled_hint")}
            disabled={!amsManagesRemain}
            withArrow
          >
            <Button
              variant="default"
              leftSection={<IconGauge size={16} />}
              onClick={() => setAdjustOpen(true)}
              disabled={amsManagesRemain}
            >
              {t("spools.adjust_remain")}
            </Button>
          </Tooltip>
        </Group>

        <Paper p="lg" radius="md" withBorder>
          <Stack gap="md">
            <Group
              gap="lg"
              wrap="wrap"
              align="center"
              style={{ rowGap: "var(--mantine-spacing-md)" }}
            >
              <SpoolIllustration
                hex={heroHex}
                hexes={spool.color_hexes}
                remain={spool.remain}
                size={120}
              />
              <Stack
                gap={6}
                style={{
                  minWidth: 0,
                  // Desktop: sit beside the illustration and grow.
                  // Mobile: force wrap to own row so the title gets full width.
                  flex: isMobile ? "1 1 100%" : "1 1 220px",
                }}
              >
                <Group gap="xs" wrap="wrap">
                  <Badge color={status.color} variant="light">
                    {status.label}
                  </Badge>
                  {spool.material && (
                    <Badge color="gray" variant="light">
                      {spool.material}
                    </Badge>
                  )}
                </Group>
                <Title
                  order={2}
                  ff={labels.primaryStyle === "code" ? "monospace" : undefined}
                  style={{
                    overflowWrap:
                      labels.primaryStyle === "code"
                        ? "anywhere"
                        : "break-word",
                  }}
                >
                  {labels.primary}
                </Title>
                {labels.secondary && (
                  <Text size="sm" c="dimmed">
                    {labels.secondary}
                  </Text>
                )}
              </Stack>
            </Group>
            <HeroRemain
              spool={spool}
              totalWeight={totalWeight}
              onAdjust={() => setAdjustOpen(true)}
            />
          </Stack>
        </Paper>

        <ReportUnknownFilamentAlert
          source={spool}
          matchType={spool.match_type}
        />

        <Card withBorder padding="lg" radius="md">
          <Stack gap="sm">
            <DetailRow label={t("slot.fields.current_location")}>
              {location ? (
                <Text size="sm" fw={500}>
                  {formatAmsLocation(location, t)}
                </Text>
              ) : (
                <Text size="sm" c="dimmed">
                  {t("spool_detail.location.not_loaded")}
                </Text>
              )}
            </DetailRow>
            <DetailRow label={t("slot.fields.last_used")}>
              <Text size="sm">
                {spool.last_used
                  ? new Date(spool.last_used).toLocaleString()
                  : "—"}
              </Text>
            </DetailRow>
            <DetailRow label={t("slot.fields.nozzle_temp")}>
              {spool.temp_min != null || spool.temp_max != null ? (
                <Text size="sm">
                  {spool.temp_min ?? "—"} – {spool.temp_max ?? "—"} °C
                </Text>
              ) : (
                <Text size="sm" c="dimmed">
                  —
                </Text>
              )}
            </DetailRow>
          </Stack>
        </Card>

        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg" verticalSpacing="lg">
          <Card withBorder padding="lg" radius="md">
            {historyQuery.isLoading ? (
              <Loader size="sm" />
            ) : (
              <SpoolUsageHistory events={historyQuery.data?.events} />
            )}
            {historyQuery.data?.has_more && (
              <Alert variant="light" color="gray" mt="md">
                {t("spool_detail.usage.has_more")}
              </Alert>
            )}
          </Card>

          <Stack gap="lg">
            <Card withBorder padding="lg" radius="md">
              <Stack gap="sm">
                <Title order={4}>{t("spool_detail.details.title")}</Title>
                <DetailRow label={t("slot.fields.spool_uid")}>
                  <CopyableMono value={spool.tag_id} />
                </DetailRow>
                {spool.variant_id && (
                  <DetailRow label={t("slot.fields.bambu_filament")}>
                    <CopyableMono value={spool.variant_id} />
                  </DetailRow>
                )}
                {totalWeight != null && (
                  <DetailRow label={t("slot.fields.total_weight")}>
                    <Text size="sm">{totalWeight} g</Text>
                  </DetailRow>
                )}
                {swatches.length > 0 && (
                  <DetailRow
                    label={t(
                      swatches.length > 1
                        ? "slot.fields.colors_hex"
                        : "slot.fields.color_hex",
                    )}
                  >
                    <CopyableMono value={swatches.join(", ")} />
                  </DetailRow>
                )}
                <DetailRow label={t("slot.fields.first_seen")}>
                  <Text size="sm">
                    {new Date(spool.first_seen).toLocaleString()}
                  </Text>
                </DetailRow>
                <DetailRow label={t("slot.fields.last_updated")}>
                  <Text size="sm">
                    {new Date(spool.last_updated).toLocaleString()}
                  </Text>
                </DetailRow>
              </Stack>
            </Card>

            <Card withBorder padding="lg" radius="md">
              <Group
                justify="space-between"
                align="center"
                wrap="nowrap"
                gap="md"
              >
                <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
                  <Text size="sm" fw={500}>
                    {t("spool_detail.archive.title")}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {t("spool_detail.archive.hint")}
                  </Text>
                </Stack>
                <Tooltip
                  label={t("spool_detail.danger_zone.remove_disabled_hint")}
                  disabled={!location}
                  withArrow
                >
                  <Button
                    variant="default"
                    leftSection={<IconArchive size={16} />}
                    loading={archiveSpool.isPending}
                    onClick={() =>
                      archiveSpool.mutate(spool.tag_id, {
                        onSuccess: () =>
                          navigate("/inventory", { replace: true }),
                      })
                    }
                    disabled={!!location}
                  >
                    {t("spool_detail.archive.action")}
                  </Button>
                </Tooltip>
              </Group>
            </Card>

            <Card
              withBorder
              padding="lg"
              radius="md"
              style={{ borderColor: "var(--mantine-color-red-4)" }}
            >
              <Stack gap="sm">
                <Title order={4} c="red">
                  {t("spool_detail.danger_zone.title")}
                </Title>
                <Group
                  justify="space-between"
                  align="center"
                  wrap="nowrap"
                  gap="md"
                >
                  <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
                    <Text size="sm" fw={500}>
                      {t("spool_detail.danger_zone.remove_title")}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {t("spool_detail.danger_zone.remove_hint")}
                    </Text>
                  </Stack>
                  <Tooltip
                    label={t("spool_detail.danger_zone.remove_disabled_hint")}
                    disabled={!location}
                    withArrow
                  >
                    <Button
                      color="red"
                      variant="outline"
                      leftSection={<IconTrash size={16} />}
                      onClick={() => setConfirmRemove(true)}
                      disabled={!!location}
                    >
                      {t("common.remove")}
                    </Button>
                  </Tooltip>
                </Group>
              </Stack>
            </Card>
          </Stack>
        </SimpleGrid>

        <AdjustRemainModal
          key={spool.tag_id}
          spool={spool}
          opened={adjustOpen}
          onClose={() => setAdjustOpen(false)}
        />

        <ConfirmModal
          opened={confirmRemove}
          onClose={() => setConfirmRemove(false)}
          onConfirm={() => {
            removeSpool.mutate(spool.tag_id, {
              onSuccess: () => navigate("/inventory", { replace: true }),
              onSettled: () => setConfirmRemove(false),
            });
          }}
          title={t("spools.remove_confirm_title")}
          body={t("spools.remove_confirm_body", { name: labels.primary })}
          loading={removeSpool.isPending}
        />
      </Stack>
    </PageShell>
  );
}

interface HeroRemainProps {
  spool: Spool;
  totalWeight: number | null;
  onAdjust: () => void;
}

function HeroRemain({ spool, totalWeight, onAdjust }: HeroRemainProps) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  if (spool.remain == null || spool.remain < 0) {
    return (
      <Group gap="xs" mt={4}>
        <Text size="sm" c="dimmed">
          {t("spool_detail.remain.no_data")}
        </Text>
        <ActionIcon
          size="sm"
          variant="subtle"
          color="gray"
          onClick={onAdjust}
          aria-label={t("spools.adjust_remain")}
        >
          <IconPencil size={14} />
        </ActionIcon>
      </Group>
    );
  }
  const remainWeight =
    totalWeight != null ? Math.round((totalWeight * spool.remain) / 100) : null;
  return (
    <Stack gap={6} maw={isMobile ? undefined : 360}>
      <Group justify="space-between" align="baseline">
        <Text size="xl" fw={700}>
          {spool.remain}%
        </Text>
        {remainWeight != null && totalWeight != null && (
          <Text size="sm" c="dimmed" ff="monospace">
            {remainWeight} / {totalWeight} g
          </Text>
        )}
      </Group>
      <Progress
        value={spool.remain}
        size="sm"
        color={spoolFillColor(spool.remain)}
      />
    </Stack>
  );
}

function BackLink() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const goBack = () => {
    // Fall back to the list when this is the first history entry
    // (e.g. a deep-linked spool URL opened in a new tab).
    if (location.key === "default") {
      navigate("/inventory");
    } else {
      navigate(-1);
    }
  };
  return (
    <Anchor
      component="button"
      type="button"
      size="sm"
      c="dimmed"
      onClick={goBack}
    >
      <Group gap={4} wrap="nowrap">
        <IconArrowLeft size={14} />
        {t("spool_detail.back")}
      </Group>
    </Anchor>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <Group justify="space-between" gap="md" wrap="nowrap" align="center">
      <Text size="sm" c="dimmed" style={{ flexShrink: 0 }}>
        {label}
      </Text>
      <div style={{ minWidth: 0, maxWidth: "60%", textAlign: "right" }}>
        {children}
      </div>
    </Group>
  );
}
