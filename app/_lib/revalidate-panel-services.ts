import { revalidatePath } from "next/cache"

export const revalidatePanelServices = () => {
  revalidatePath("/panel/services")
  revalidatePath("/panel")
  revalidatePath("/panel/agenda")
  revalidatePath("/(client)/barbershops/[id]", "page")
  revalidatePath("/(client)/barbershops", "page")
  revalidatePath("/bookings")
  revalidatePath("/")
}
