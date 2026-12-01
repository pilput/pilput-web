import { BarChart3, Eye, FilePlus, FileSearch, FileText, Heart, MessageCircle, Tags as TagsIcon, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Tags } from "@/types/post";
import type { PostReport } from "@/types/report";
import { StatCard } from "@/components/dashboard/StatCard";
import { displayName } from "../utils";

interface TopPostsSectionProps {
  postReport: PostReport | null;
  tags: Tags[];
  tagId: string;
  isLoading: boolean;
  onTagIdChange: (value: string) => void;
}

export function TopPostsSection({
  postReport,
  tags,
  tagId,
  isLoading,
  onTagIdChange,
}: TopPostsSectionProps) {
  return (
    <Card className="gap-0 rounded-xl py-0">
      <CardHeader className="border-b border-border py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <BarChart3 className="size-4 text-primary" aria-hidden />
              Posts
            </CardTitle>
            <CardDescription className="text-sm">
              Top posts ranked by views, likes, and comments in the selected range.
            </CardDescription>
          </div>
          {tags.length > 0 && (
            <div className="space-y-1.5">
            <Label htmlFor="report-tag-filter" className="text-xs text-muted-foreground">
              Tag
            </Label>
            <Select value={tagId} onValueChange={(value) => value !== null && onTagIdChange(value)} items={[{ value: "all", label: "All tags" }, ...tags.map((tag) => ({ value: String(tag.id), label: tag.name }))]}>
              <SelectTrigger id="report-tag-filter" className="h-10 w-full cursor-pointer sm:w-[200px]">
                <SelectValue placeholder="Filter by tag" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="cursor-pointer">All tags</SelectItem>
                {tags.map((tag) => (
                  <SelectItem key={tag.id ?? tag.name} value={String(tag.id)} className="cursor-pointer">
                    {tag.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4">
          <StatCard
            title="Total posts"
            value={(postReport?.totalPosts ?? 0).toLocaleString()}
            icon={FileText}
            iconClassName="bg-chart-5/10 text-chart-5"
            isLoading={isLoading}
          />
          <StatCard
            title="New this period"
            value={(postReport?.newPostsThisPeriod ?? 0).toLocaleString()}
            icon={FilePlus}
            iconClassName="bg-chart-3/10 text-chart-3"
            isLoading={isLoading}
          />
          <StatCard
            title="Views"
            value={(postReport?.totalViews ?? 0).toLocaleString()}
            icon={Eye}
            iconClassName="bg-chart-2/10 text-chart-2"
            isLoading={isLoading}
          />
          <StatCard
            title="Likes"
            value={(postReport?.totalLikes ?? 0).toLocaleString()}
            icon={Heart}
            iconClassName="bg-rose-500/10 text-rose-600 dark:text-rose-400"
            isLoading={isLoading}
          />
          <StatCard
            title="Comments"
            value={(postReport?.totalComments ?? 0).toLocaleString()}
            icon={MessageCircle}
            iconClassName="bg-chart-4/10 text-chart-4"
            isLoading={isLoading}
          />
          <StatCard
            title="Avg engagement"
            value={`${(postReport?.avgEngagementRate ?? 0).toFixed(2)}%`}
            icon={TrendingUp}
            iconClassName="bg-primary/10 text-primary"
            isLoading={isLoading}
          />
        </div>

        <div className="overflow-hidden rounded-lg border border-border">
            <Table className="min-w-[720px]">
              <TableCaption className="sr-only">Top posts by engagement</TableCaption>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Author</TableHead>
                  <TableHead className="text-right">Views</TableHead>
                  <TableHead className="text-right">Likes</TableHead>
                  <TableHead className="text-right">Comments</TableHead>
                  <TableHead className="text-right">Engagement</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-6" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[220px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-4 w-10 ml-auto" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-4 w-10 ml-auto" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-4 w-10 ml-auto" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : !postReport || postReport.topPosts.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={7}>
                      <EmptyState
                        compact
                        icon={FileSearch}
                        title="No posts found for this period"
                        description={
                          tagId !== "all"
                            ? "Try clearing the tag filter or picking a wider date range."
                            : "Publish or pick a wider date range to see top posts."
                        }
                        actions={
                          tagId !== "all"
                            ? [
                                {
                                  label: "Clear tag filter",
                                  variant: "outline",
                                  onClick: () => onTagIdChange("all"),
                                },
                              ]
                            : []
                        }
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  postReport.topPosts.map((post, index) => (
                    <TableRow key={post.id} className="hover:bg-muted/50">
                      <TableCell className="text-muted-foreground tabular-nums">{index + 1}</TableCell>
                      <TableCell className="max-w-[280px] truncate font-medium" title={post.title ?? undefined}>
                        {post.title ?? "Untitled"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{displayName(post.author)}</TableCell>
                      <TableCell className="text-right tabular-nums">{post.views.toLocaleString()}</TableCell>
                      <TableCell className="text-right tabular-nums">{post.likes.toLocaleString()}</TableCell>
                      <TableCell className="text-right tabular-nums">{post.comments.toLocaleString()}</TableCell>
                      <TableCell className="text-right tabular-nums">{post.engagementRate.toFixed(2)}%</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
        </div>

        {!isLoading && postReport && postReport.tagPerformance.length > 0 && (
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
              <TagsIcon className="size-4 text-muted-foreground" aria-hidden />
              Tag performance
            </h3>
            <ul className="flex flex-wrap gap-2">
              {postReport.tagPerformance.map((tag) => (
                <li key={tag.id}>
                  <Badge variant="outline" className="h-auto px-2.5 py-1 text-xs font-medium">
                    {tag.name}
                    <span className="ml-1.5 font-normal tabular-nums text-muted-foreground">
                      {tag.postCount} posts &middot; {tag.totalViews.toLocaleString()} views
                    </span>
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
