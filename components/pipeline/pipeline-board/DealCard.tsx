import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { formatRupiah } from "@/lib/helper/currency"
import { useGetPipelineStore } from "@/lib/store/pipeline"
import { stageColor as solidStageColor, stageTint } from "@/components/pipeline/stage-editor/stageRules"
import { DealCardProps } from "@/lib/types/Pipeline"
import { Calendar, Clock, Loader2 } from "lucide-react"
import React from "react"
import { useT } from "@/lib/hooks/useT"
import { formatText } from "@/lib/utils/language"
import type { Dictionary } from "@/lib/constants/i18n"

// Colour of the probability badge, so the likely wins stand out at a glance.
const probabilityColor = (probability: number) =>
  probability >= 80
    ? "bg-green-100 text-green-700"
    : probability >= 40
      ? "bg-amber-100 text-amber-700"
      : "bg-gray-100 text-gray-600"

// Countdown on an expired deal's tag. The API never sends a negative number:
// 0 covers a deal already due that its delete job has not reached yet.
const deletionLabel = (days: number, text: Dictionary["pipeline"]["card"]) =>
  days > 1
    ? formatText(text.deletedInDays, { count: days })
    : days === 1
      ? text.deletedTomorrow
      : text.deletedToday

// A week or less left reads as urgent; no countdown at all is not.
const deletionTagColor = (days: number | undefined) =>
  days !== undefined && days <= 7
    ? "bg-red-50 text-red-700 border-red-200"
    : "bg-amber-50 text-amber-700 border-amber-200"

function DealCardComponent({ id, deal_name, company, amount, expected_close_date, wonDate, avatar, avatar_initial, lostDate, stageName, stageColor, product, probability_of_close, is_expired, days_until_deletion, isSaving, isHighlighted }: DealCardProps) {
  const isExpired = Boolean(is_expired)
  const daysLeft = days_until_deletion
  const { setEditId, setIsModalOpen, setStage } = useGetPipelineStore();
  const { t } = useT();
  const text = t.pipeline.card;
  // The badge takes the stage's colour from the API; grey without one.
  const badgeStyle = stageColor
    ? { backgroundColor: stageTint(stageColor, 0.16), color: solidStageColor(stageColor) }
    : undefined
  return (
    <Card
      // overflow-hidden rounds the strip's top corners with the card's; pt-0
      // drops the card's top padding so the strip sits flush on its top edge.
      className={`group relative overflow-hidden bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition cursor-pointer ${isExpired ? "pt-0" : ""} ${isHighlighted ? "ring-2 ring-primary ring-offset-2" : ""}`}
      onClick={() => {
        setEditId(id)
        setStage(stageName)
        setIsModalOpen(true)
      }}>
      {isSaving && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50" aria-busy="true">
          <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label={text.saving} />
        </div>
      )}

      {/* Full-width strip on the card's top edge: rounded on top (the card's
          corners), square below. It stays fully opaque; only the details fade. */}
      {isExpired && (
        <div
          title={text.expiredHint}
          className={`flex items-center gap-1.5 border-b px-4 py-1.5 text-[11px] font-medium ${deletionTagColor(daysLeft)}`}
        >
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span className="font-semibold">{text.expired}</span>
          {daysLeft !== undefined && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{deletionLabel(daysLeft, text)}</span>
            </>
          )}
        </div>
      )}

      <CardContent className="p-4 space-y-4">
        <div className={`space-y-4 transition-opacity ${isExpired ? "opacity-60 group-hover:opacity-100" : ""}`}>
          <div className="space-y-1.5">
            <div className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold ${badgeStyle ? "" : "bg-gray-100 text-gray-700"}`} style={badgeStyle}>
              {deal_name || text.noName}
            </div>
            <div>
              <p className="text-xs text-gray-500 line-clamp-1">{company.name}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-xl font-bold text-gray-900">{formatRupiah(amount)}</p>
            <span
              title={text.probability}
              className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold ${probabilityColor(probability_of_close ?? 0)}`}
            >
              {probability_of_close ?? 0}%
            </span>
          </div>

          <div className="flex items-center justify-between pt-1">
            {(expected_close_date || wonDate || lostDate) && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                <span>
                  {wonDate
                    ? formatText(text.won, { date: wonDate })
                    : lostDate
                      ? formatText(text.lost, { date: lostDate })
                      : formatText(text.close, { date: expected_close_date ?? "" })}
                </span>
              </div>
            )}

            <Avatar className="h-7 w-7 border">
              {avatar && <AvatarImage src={avatar} alt={deal_name} />}
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                {avatar_initial || company.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
          </div>
        </div>

      </CardContent>
    </Card>
  )
}

export const DealCard = React.memo(DealCardComponent)
