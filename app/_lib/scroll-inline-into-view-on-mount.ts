export const scrollInlineIntoViewOnMount = (node: HTMLElement | null) => {
  node?.scrollIntoView({ block: "nearest", inline: "center" })
}
