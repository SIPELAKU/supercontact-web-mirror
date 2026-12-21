"use client"

import dynamic from "next/dynamic"
import type { PipelineBoardProps } from "./PipelineBoard"

const PipelineBoard = dynamic(() => import("./PipelineBoard"), {
  ssr: false,
})

export default function PipelineBoardWrapper(props: PipelineBoardProps) {
  return <PipelineBoard {...props} />
}
