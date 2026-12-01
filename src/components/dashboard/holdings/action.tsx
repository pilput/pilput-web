import { useState } from "react";
import { MoreHorizontal, Copy, Pencil, Trash2, AlertTriangle, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useHoldingsStore } from "@/stores/holdingsStore";
import type { Holding } from "@/types/holding";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const HoldingActionComponent = ({
  holding,
  onEdit,
}: {
  holding: Holding;
  onEdit: (holding: Holding) => void;
}) => {
  const deleteHolding = useHoldingsStore((state) => state.deleteHolding);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const onDuplicate = () => {
    // Create a duplicate holding without the ID and timestamps
    const duplicatedHolding: Holding = {
      ...holding,
      id: 0,
      name: `${holding.name} (Copy)`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    onEdit(duplicatedHolding);
  };
  const onDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteHolding(holding.id);
      setDeleteDialogOpen(false);
    } catch (error) {
      // Error handling is done in the store
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="size-8 cursor-pointer"
              aria-label={`Actions for ${holding.name}`}
            >
              <MoreHorizontal className="size-4 text-muted-foreground" aria-hidden />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="truncate text-xs font-medium text-muted-foreground">
              {holding.name}
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuItem onClick={() => onEdit(holding)} className="cursor-pointer">
            <Pencil className="mr-2 size-4" aria-hidden />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onDuplicate} className="cursor-pointer">
            <Copy className="mr-2 size-4" aria-hidden />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setDeleteDialogOpen(true)}
            className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
          >
            <Trash2 className="mr-2 size-4" aria-hidden />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={deleteDialogOpen} onOpenChange={(open) => !isDeleting && setDeleteDialogOpen(open)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-full bg-destructive/10">
                <AlertTriangle className="size-4 text-destructive" aria-hidden />
              </span>
              Delete holding?
            </DialogTitle>
            <DialogDescription className="pt-2">
              This permanently removes{" "}
              <span className="font-semibold text-foreground">{holding.name}</span>{" "}
              from your portfolio. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              type="button"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={isDeleting}
              className="h-10 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              type="button"
              onClick={onDelete}
              disabled={isDeleting}
              className="h-10 cursor-pointer gap-2"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                  Deleting…
                </>
              ) : (
                <>
                  <Trash2 className="size-4" aria-hidden />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default HoldingActionComponent;
