import { Button, Card, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router-dom";

interface EmptyStateCardProps {
  title: string;
  description: string;
  action?: {
    label: string;
    to?: string;
    state?: unknown;
    onClick?: () => void;
    loading?: boolean;
  };
}

export function EmptyStateCard({
  title,
  description,
  action,
}: EmptyStateCardProps) {
  return (
    <Card bd="1px solid var(--line)" padding="xl">
      <Stack gap="md" align="center" ta="center">
        <Title order={2} fz="xl">
          {title}
        </Title>
        <Text size="sm" c="dimmed" maw={420} style={{ textWrap: "balance" }}>
          {description}
        </Text>
        {action &&
          (action.to ? (
            <Button component={Link} to={action.to} state={action.state}>
              {action.label}
            </Button>
          ) : (
            <Button onClick={action.onClick} loading={action.loading}>
              {action.label}
            </Button>
          ))}
      </Stack>
    </Card>
  );
}
