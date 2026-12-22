import { useMemo, useRef, useState } from "react"
import { format, isSameDay } from "date-fns"
import { getBookings } from "../_actions/get-bookings"
import {
  getBarberTimeList,
  type DayBarber,
  type DayAvailability,
} from "../_lib/booking-barbers"

interface UseDayBookingsOptions {
  serviceId: string
}

const CLOSED_DAY_MESSAGE = "Barbearia fechada neste dia."

const NO_BARBERS_MESSAGE = "Nenhum barbeiro realiza este serviço no momento"

const LOAD_TIMES_ERROR_MESSAGE =
  "Não foi possível carregar os horários. Tente novamente."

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
      if (loaded.closed) setStatusMessage(CLOSED_DAY_MESSAGE)
      else if (loaded.barbers.length === 0) setStatusMessage(NO_BARBERS_MESSAGE)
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
      return Promise.resolve(undefined)
    }
    return loadDayBookingsWithLoading(date)
  }

  const retry = () => {
    const current = selectedDayRef.current
    if (!current) return Promise.resolve(undefined)
    setStatusMessage("")
    return loadDayBookingsWithLoading(current)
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

  const reloadTimes = (day: Date) => loadDayBookingsWithLoading(day)

  const clearStatusMessage = () => setStatusMessage("")

  const announce = (message: string) => setStatusMessage(message)

  const barbers = useMemo<DayBarber[]>(() => {
    if (!selectedDay || !availability) return []
    const day = format(selectedDay, "yyyy-MM-dd")
    return availability.barbers.map((barber) => ({
      ...barber,
      hasTimes: getBarberTimeList(availability, day, barber.id).length > 0,
    }))
  }, [availability, selectedDay])

  const getTimesForBarber = (barberId: string) => {
    if (!selectedDay || !availability) return []
    return getBarberTimeList(
      availability,
      format(selectedDay, "yyyy-MM-dd"),
      barberId,
    )
  }

  const noBarbers =
    !!selectedDay &&
    !isLoadingTimes &&
    !loadError &&
    availability !== null &&
    !availability.closed &&
    availability.barbers.length === 0

  const closed =
    !!selectedDay &&
    !isLoadingTimes &&
    !loadError &&
    availability !== null &&
    availability.closed

  return {
    selectedDay,
    barbers,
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
    getTimesForBarber,
    noBarbers,
    closed,
  }
}

export default useDayBookings
