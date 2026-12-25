import { Gamepad2 } from "lucide-react";
import { renderPrimaryCover } from "./covers/board-arcade-covers";
import { renderSecondaryCover } from "./covers/puzzle-reflex-covers";

export function GameCover({ slug, title }: { slug: string; title: string }) {
  const artwork = renderPrimaryCover(slug) ?? renderSecondaryCover(slug);

  if (artwork) {
    return (
      <div
        className="relative aspect-[16/10] w-full overflow-hidden bg-muted/30"
        role="img"
        aria-label={`${title} cover illustration`}
      >
        {artwork}
      </div>
    );
  }

  return (
    <div className="flex aspect-[16/10] w-full items-center justify-center bg-primary-soft text-primary">
      <Gamepad2 className="size-10" />
    </div>
  );
}
