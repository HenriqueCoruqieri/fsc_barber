export const scrollIntoViewOnMount = (node: HTMLElement | null) => {
  node?.scrollIntoView({ block: "center" })
}
