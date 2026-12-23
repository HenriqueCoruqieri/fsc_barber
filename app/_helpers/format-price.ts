const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

const formatPrice = (value: number) => currencyFormatter.format(value)

export default formatPrice
