import { useMemo, useRef, useState } from "react"
import { format, isSameDay } from "date-fns"
import { getBookings } from "../_actions/get-bookings"
import { getBarbershopNow, getBookingTimeList } from "../_lib/booking-schedule"
import { getFreeBarbersAt, type DayAvailability } from "../_lib/booking-barbers"

interface UseDayBookingsOptions {
  serviceId: string
}

interface GetTimeListProps {
  availability: DayAvailability
  selectedDay: Date
}

const NO_BARBERS_MESSAGE = "Nenhum barbeiro disponível nesta barbearia"

const LOAD_TIMES_ERROR_MESSAGE =
  "Não foi possível carregar os horários. Tente novamente."

const getTimeList = ({ availability, selectedDay }: GetTimeListProps) => {
  const now = getBarbershopNow()
  const isTodayInBarbershop = format(selectedDay, "yyyy-MM-dd") === now.day

  return getBookingTimeList(availability.slotIntervalMinutes).filter((time) => {
    if (isTodayInBarbershop && time <= now.time) {
      return false
    }

    return getFreeBarbersAt(availability, time).length > 0
  })
}

const useDayBookings = ({ serviceId }: UseDayBookingsOptions) => {
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(undefined)
  const [availability, setAvailability] = useState<DayAvailability | null>(null)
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
      const loaded = await getBookings({
        day: format(day, "yyyy-MM-dd"),
        serviceId,
      })
      if (requestId !== requestIdRef.current) return
      setAvailability(loaded)
      setLoadError(false)
      if (loaded.barbers.length === 0) setStatusMessage(NO_BARBERS_MESSAGE)
      return loaded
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
    setStatusMessage("")
    setSelectedDay(date)
    setAvailability(null)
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
    setAvailability(null)
    setStatusMessage("")
  }

  const isSelectedDay = (day: Date) => {
    const current = selectedDayRef.current
    return !!current && isSameDay(current, day)
  }

  const reloadTimes = async (day: Date) => {
    const loaded = await loadDayBookingsWithLoading(day)
    if (!loaded) return loaded
    if (loaded.barbers.length === 0) return loaded
    const available = getTimeList({
      availability: loaded,
      selectedDay: day,
    }).length
    if (available === 0) {
      setStatusMessage(
        "Horários atualizados. Não há horários disponíveis para este dia.",
      )
      return loaded
    }
    setStatusMessage(
      available === 1
        ? "Horários atualizados. 1 horário disponível."
        : `Horários atualizados. ${available} horários disponíveis.`,
    )
    return loaded
  }

  const clearStatusMessage = () => setStatusMessage("")

  const announce = (message: string) => setStatusMessage(message)

  const getFreeBarbers = (time: string) =>
    availability ? getFreeBarbersAt(availability, time) : []

  const timeList = useMemo(() => {
    if (!selectedDay || !availability) return []
    return getTimeList({ availability, selectedDay })
  }, [availability, selectedDay])

  const noBarbers =
    !!selectedDay &&
    !isLoadingTimes &&
    !loadError &&
    availability !== null &&
    availability.barbers.length === 0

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
    noBarbers,
  }
}

export default useDayBookings
