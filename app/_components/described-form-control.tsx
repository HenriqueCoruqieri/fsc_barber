import type { ReactNode } from "react"
import { FormControl, useFormField } from "./ui/form"

interface DescribedFormControlProps {
  hintId: string
  children: ReactNode
}

const DescribedFormControl = ({
  hintId,
  children,
}: DescribedFormControlProps) => {
  const { error, formMessageId } = useFormField()

  return (
    <FormControl
      aria-describedby={error ? `${hintId} ${formMessageId}` : hintId}
    >
      {children}
    </FormControl>
  )
}

export default DescribedFormControl
