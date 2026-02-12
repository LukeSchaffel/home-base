import { createFileRoute, Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import {
  Package,
  ShoppingCart,
  AlertTriangle,
  CircleAlert,
  ClipboardCheck,
  Megaphone,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSupplies } from "@/features/supplies/supplies.queries";
import { useShoppingLists } from "@/features/shopping/shopping.queries";
import { useRecentAnnouncements } from "@/features/announcements/announcements.queries";
import { useDueAndOverdueTasks } from "@/features/tasks/tasks.queries";
import { TaskDueBadge } from "@/features/tasks/components/task-due-badge";
import { useHousehold } from "@/features/household/household.context";
import { SupplyStatusBadge } from "@/features/supplies/components/supply-status-badge";

export const Route = createFileRoute("/")({
  component: DashboardPage,
});

function DashboardPage() {
  const { household, loading: householdLoading } = useHousehold();
  const { data: supplies, isLoading: suppliesLoading } = useSupplies();
  const { data: shoppingLists, isLoading: listsLoading } = useShoppingLists();
  const { data: recentAnnouncements, isLoading: announcementsLoading } =
    useRecentAnnouncements(5);
  const { data: dueTasks, isLoading: tasksLoading } =
    useDueAndOverdueTasks(5);

  const isLoading =
    householdLoading || suppliesLoading || listsLoading || announcementsLoading || tasksLoading;

  const lowSupplies = supplies?.filter((s) => s.status === "low") ?? [];
  const outSupplies = supplies?.filter((s) => s.status === "out") ?? [];
  const needsAttention = [...outSupplies, ...lowSupplies];
  const totalSupplies = supplies?.length ?? 0;
  const activeListCount = shoppingLists?.length ?? 0;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {household?.name ?? "Dashboard"}
        </h1>
        <p className="text-muted-foreground">
          Here's what's happening at home.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Supplies
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSupplies}</div>
            <p className="text-xs text-muted-foreground">items tracked</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Needs Attention
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{needsAttention.length}</div>
            <p className="text-xs text-muted-foreground">
              {outSupplies.length} out, {lowSupplies.length} running low
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Shopping Lists
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeListCount}</div>
            <p className="text-xs text-muted-foreground">active lists</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Recent Announcements */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Megaphone className="h-4 w-4 text-muted-foreground" />
                Recent Announcements
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                asChild
              >
                <Link to="/announcements">View all</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentAnnouncements && recentAnnouncements.length > 0 ? (
              <div className="space-y-2">
                {recentAnnouncements.map((a) => (
                  <Link
                    key={a.id}
                    to="/announcements"
                    className="flex flex-col gap-0.5 rounded-md border p-2.5 transition-colors hover:bg-accent/50"
                  >
                    <span className="font-medium truncate text-sm">
                      {a.title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {a.author_display_name} ·{" "}
                      {formatDistanceToNow(new Date(a.created_at), {
                        addSuffix: true,
                      })}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No announcements yet.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Needs Attention */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <CircleAlert className="h-4 w-4 text-amber-500" />
                Needs Attention
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                asChild
              >
                <Link to="/supplies">View all</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {needsAttention.length > 0 ? (
              <div className="space-y-2">
                {needsAttention.slice(0, 5).map((supply) => (
                  <div
                    key={supply.id}
                    className="flex items-center justify-between gap-2 rounded-md border p-2.5"
                  >
                    <span className="font-medium truncate text-sm">
                      {supply.name}
                    </span>
                    <SupplyStatusBadge status={supply.status} />
                  </div>
                ))}
                {needsAttention.length > 5 && (
                  <p className="text-xs text-muted-foreground text-center pt-1">
                    +{needsAttention.length - 5} more
                  </p>
                )}
              </div>
            ) : totalSupplies > 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                All stocked!
              </p>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No supplies yet.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Tasks Due */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
                Tasks Due
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                asChild
              >
                <Link to="/tasks">View all</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {dueTasks && dueTasks.length > 0 ? (
              <div className="space-y-2">
                {dueTasks.map((task) => (
                  <Link
                    key={task.id}
                    to="/tasks"
                    className="flex items-center justify-between gap-2 rounded-md border p-2.5 transition-colors hover:bg-accent/50"
                  >
                    <span className="font-medium truncate text-sm">
                      {task.name}
                    </span>
                    <TaskDueBadge task={task} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">
                All caught up!
              </p>
            )}
          </CardContent>
        </Card>

        {/* Placeholder 2 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Coming soon</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground py-4 text-center">
              More features here.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
