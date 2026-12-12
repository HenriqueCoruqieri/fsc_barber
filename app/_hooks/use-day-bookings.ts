import { useMemo, useRef, useState } from "react"
import { format, isSameDay } from "date-fns"
import { Booking } from "@prisma/client"
import { getBookings } from "../_actions/get-bookings"
import {
  getBarbershopNow,
  getBarbershopTime,
  getBookingTimeList,
} from "../_lib/booking-schedule"
import type { BookingBarber } from "../_lib/booking-barbers"

interface UseDayBookingsOptions {
  serviceId: string
}

interface GetTimeListProps {
  bookings: Pick<Booking, "date">[]
  selectedDay: Date
}

const TIME_LIST = getBookingTimeList()

const MOCK_NO_BARBERS = false

const MOCK_BARBERS: BookingBarber[] = [
  {
    id: "mock-barber-1",
    name: "Lucas Rosa",
    image: "/logo.png",
    initials: "LR",
  },
  { id: "mock-barber-2", name: "Bruno", image: null, initials: "B" },
  {
    id: "mock-barber-3",
    name: "Carlos Eduardo Albuquerque",
    image: "/logo.png",
    initials: "CA",
  },
]

const MOCK_BUSY_BY_SLOT: string[][] = [
  [],
  ["mock-barber-1"],
  ["mock-barber-1", "mock-barber-3"],
  ["mock-barber-1", "mock-barber-2", "mock-barber-3"],
]

const NO_BARBERS_MESSAGE = "Nenhum barbeiro disponível nesta barbearia"

const getMockFreeBarbers = (time: string) => {
  if (MOCK_NO_BARBERS) return []
  const busy =
    MOCK_BUSY_BY_SLOT[TIME_LIST.indexOf(time) % MOCK_BUSY_BY_SLOT.length]
  return MOCK_BARBERS.filter((barber) => !busy.includes(barber.id))
}

const LOAD_TIMES_ERROR_MESSAGE =
  "Não foi possível carregar os horários. Tente novamente."

const getTimeList = ({ bookings, selectedDay }: GetTimeListProps) => {
  const now = getBarbershopNow()
  const isTodayInBarbershop = format(selectedDay, "yyyy-MM-dd") === now.day

  return TIME_LIST.filter((time) => {
    if (isTodayInBarbershop && time <= now.time) {
      return false
    }

    if (getMockFreeBarbers(time).length === 0) return false

    return !bookings.some((booking) => getBarbershopTime(booking.date) === time)
  })
}

const useDayBookings = ({ serviceId }: UseDayBookingsOptions) => {
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(undefined)
  const [dayBookings, setDayBookings] = useState<Pick<Booking, "date">[]>([])
  const [isLoadingTimes, setIsLoadingTimes] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [statusMessage, setStatusMessage] = useState("")
  const selectedDayRef = useRef<Date | undefined>(undefined)
  const requestIdRef = useRef(0)

  const loadDayBookingsWithLoading = async (day: Date) => {
    requestIdRef.current += 1
    const requestId = requestIdRef.current
    setLoadError(false)
    setIsLoadingTimes(true)
    try {
      const bookings = await getBookings({
        day: format(day, "yyyy-MM-dd"),
        serviceId,
      })
      if (requestId !== requestIdRef.current) return
      setDayBookings(bookings)
      setLoadError(false)
      return bookings
    } catch {
      if (requestId === requestIdRef.current) {
        setLoadError(true)
        setStatusMessage(LOAD_TIMES_ERROR_MESSAGE)
      }
      return
    } finally {
      if (requestId === requestIdRef.current) setIsLoadingTimes(false)
    }
  }

  const selectDay = (date: Date | undefined) => {
    selectedDayRef.current = date
    requestIdRef.current += 1
    setStatusMessage(date && MOCK_NO_BARBERS ? NO_BARBERS_MESSAGE : "")
    setSelectedDay(date)
    setDayBookings([])
    setLoadError(false)
    if (!date) {
      setIsLoadingTimes(false)
      return
    }
    void loadDayBookingsWithLoading(date)
  }

  const retry = () => {
    const current = selectedDayRef.current
    if (!current) return
    setStatusMessage("")
    void loadDayBookingsWithLoading(current)
  }

  const reset = () => {
    selectedDayRef.current = undefined
    requestIdRef.current += 1
    setIsLoadingTimes(false)
    setLoadError(false)
    setSelectedDay(undefined)
    setDayBookings([])
    setStatusMessage("")
  }

  const isSelectedDay = (day: Date) => {
    const current = selectedDayRef.current
    return !!current && isSameDay(current, day)
  }

  const reloadTimes = async (day: Date) => {
    const bookings = await loadDayBookingsWithLoading(day)
    if (!bookings) return
    const available = getTimeList({ bookings, selectedDay: day }).length
    if (available === 0) {
      setStatusMessage(
        "Horários atualizados. Não há horários disponíveis para este dia.",
      )
      return
    }
    setStatusMessage(
      available === 1
        ? "Horários atualizados. 1 horário disponível."
        : `Horários atualizados. ${available} horários disponíveis.`,
    )
  }

  const clearStatusMessage = () => setStatusMessage("")

  const announce = (message: string) => setStatusMessage(message)

  const getFreeBarbers = (time: string) => getMockFreeBarbers(time)

  const timeList = useMemo(() => {
    if (!selectedDay) return []
    return getTimeList({
      bookings: dayBookings,
      selectedDay,
    })
  }, [dayBookings, selectedDay])

  return {
    selectedDay,
    timeList,
    isLoadingTimes,
    loadError,
    statusMessage,
    selectDay,
    retry,
    reset,
    isSelectedDay,
    reloadTimes,
    clearStatusMessage,
    announce,
    getFreeBarbers,
    noBarbers: MOCK_NO_BARBERS,
  }
}

export default useDayBookings
