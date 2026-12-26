"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Cursor } from "@/globals/Cursor/cursor"
import { DragScroll } from "@/globals/DragScroll/drag-scroll"
import { SectionHeading } from "@/globals/SectionHeading/section-heading"
import {
  regionsView,
  UNKNOWN_REGION,
  REGION_ALIASES,
  type RegionRow,
  type RegionsView,
} from "@/lib/regions"
import { useStats } from "@/lib/stats"
import { cn, enterClass, formatBytes, formatUtcTime } from "@/lib/utils"

// text-muted-foreground repeats type-micro's color so cn drops TableHead's
// text-foreground, which would otherwise win in the stylesheet.
const headClassName = "type-micro text-muted-foreground"

const cellClassName = "py-3 text-right font-mono tabular-nums"

// fallback "none" so an unknown code yields no name instead of echoing the
// code itself ("XX" -> "xx").
const countryNames = new Intl.DisplayNames(["en"], {
  type: "region",
  fallback: "none",
})

function countryName(code: string) {
  if (code === UNKNOWN_REGION) return "no valid region declared"
  try {
    return countryNames.of(REGION_ALIASES[code] ?? code)?.toLowerCase() ?? ""
  } catch {
    return ""
  }
}

// No default: a status added to RegionsView fails to compile here instead of
// borrowing another status's label.
function emptyLabel(view: RegionsView): string {
  switch (view.status) {
    case "loading":
      return "loading"
    case "error":
      return "stats unavailable"
    case "catching-up":
      return `catching up · block ${view.lastBlock}`
    case "ok":
      return "no nodes registered yet"
    case "unindexed":
      return "not indexed yet"
  }
}

// The figure with a small fill bar beside it. The figure carries the value, so
// the bar is aria-hidden; it shows from sm up to keep the table narrow on
// phones, and the figure's fixed width keeps the bars aligned down the column.
function CacheHit({ row }: { row: RegionRow }) {
  if (row.cacheHit === null) return <>—</>
  const percent = row.cacheHit * 100
  return (
    <div className="flex items-center justify-end gap-2">
      <div
        aria-hidden
        className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-muted-foreground/20 sm:block"
      >
        <div
          className="h-full bg-accent-green/50 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="w-14">{percent.toFixed(1)}%</span>
    </div>
  )
}

export function ByRegion() {
  const view = regionsView(useStats())
  const rows = view.status === "ok" ? view.rows : []
  return (
    <section
      id="by-region"
      aria-labelledby="by-region-heading"
      tabIndex={-1}
      className="flex w-full flex-col gap-5 outline-none"
    >
      <SectionHeading id="by-region-heading" title="by region">
        registered nodes, and bytes served from{" "}
        <span className="font-mono">FeeRouter</span> settlements, grouped by the
        region each operator declares on{" "}
        <span className="font-mono">CapacityBond</span>
        {view.status === "ok" && view.staleSince !== null && (
          <>, as of {formatUtcTime(view.staleSince)} utc</>
        )}
        .
      </SectionHeading>
      <DragScroll label="by region table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={headClassName}>region</TableHead>
              <TableHead className={`${headClassName} text-right`}>
                nodes
              </TableHead>
              <TableHead className={`${headClassName} text-right`}>
                bytes served
              </TableHead>
              <TableHead className={`${headClassName} text-right`}>
                cache hit
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className={enterClass(view.status === "loading")}>
            {rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-8 text-center font-mono text-muted-foreground lowercase"
                >
                  {emptyLabel(view)}
                  {view.status === "loading" && <Cursor />}
                </TableCell>
              </TableRow>
            )}
            {rows.map((region) => (
              <TableRow key={region.code}>
                <TableCell className="py-3">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono font-semibold">
                      {region.code === UNKNOWN_REGION ? "??" : region.code}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {countryName(region.code)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className={cellClassName}>{region.nodes}</TableCell>
                <TableCell className={cellClassName}>
                  {formatBytes(Number(region.bytesServed))}
                </TableCell>
                <TableCell className={cellClassName}>
                  <CacheHit row={region} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          {view.status === "ok" && rows.length > 0 && (
            <TableFooter
              className={cn(
                "bg-transparent text-muted-foreground",
                enterClass(false)
              )}
            >
              <TableRow className="hover:bg-transparent">
                <TableCell className="py-3 type-micro">network</TableCell>
                <TableCell className={cellClassName}>
                  {view.network.nodes}
                </TableCell>
                <TableCell className={cellClassName}>
                  {formatBytes(Number(view.network.bytesServed))}
                </TableCell>
                <TableCell className={cellClassName}>
                  <CacheHit row={view.network} />
                </TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </DragScroll>
      <div className="flex flex-col gap-2 type-prose">
        <p>
          cache hit is the share of bytes served that a region&apos;s nodes
          didn&apos;t pay a peer to pull, from{" "}
          <span className="font-mono">PaymentPool</span> redemptions. pulls from
          a publisher&apos;s origin are free, so they don&apos;t count as
          misses.
        </p>
        <p>
          regions are self-declared. peers measure each node&apos;s latency and
          rank down one that doesn&apos;t match its region.
        </p>
      </div>
    </section>
  )
}
