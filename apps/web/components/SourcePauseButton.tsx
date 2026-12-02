import { toggleSourcePausedFormAction } from "@/app/operator/actions";

type Props = { sourceId: string; paused: boolean; slug: string };

export function SourcePauseButton({ sourceId, paused, slug }: Props) {
  return (
    <form action={toggleSourcePausedFormAction}>
      <input type="hidden" name="sourceId" value={sourceId} />
      <input type="hidden" name="paused" value={paused ? "0" : "1"} />
      <button
        type="submit"
        className="rounded border border-border px-2 py-1 text-xs hover:border-accent"
      >
        {paused ? `Resume ${slug}` : `Pause ${slug}`}
      </button>
    </form>
  );
}